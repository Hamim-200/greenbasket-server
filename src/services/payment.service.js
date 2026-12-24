import mongoose from "mongoose";
import { ORDER_STATUS, PAYMENT_STATUS, TRANSACTION_STATUS } from "../constants/index.js";
import { clientUrl, isProduction } from "../config/env.js";
import { stripe, toStripeAmount } from "../lib/stripe.js";
import { Cart, Order, Transaction } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";
import { newTranId } from "../utils/ids.js";
import { returnStock } from "./order.service.js";

const CURRENCY = "bdt";
// Stripe needs at least 30 minutes (counted when Stripe receives the request), so we use 60
const SESSION_MINUTES = 60;

// Step 1: create a Pending transaction and a Stripe Checkout Session for it.
export async function startCardPayment({ user, checkoutId, orders, cart }) {
  const amount = orders.reduce((sum, o) => sum + o.total, 0);
  const transaction = await Transaction.create({
    tranId: newTranId(),
    checkoutId,
    orders: orders.map((o) => o._id),
    customer: user._id,
    amount,
  });
  await Order.updateMany({ _id: { $in: transaction.orders } }, { $set: { transaction: transaction._id } });

  try {
    // One line per store order, so the Stripe receipt matches our orders
    const storeName = new Map(cart.stores.map((g) => [String(g.store._id), g.store.name]));
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      client_reference_id: transaction.tranId,
      metadata: { tranId: transaction.tranId, checkoutId },
      payment_intent_data: { metadata: { tranId: transaction.tranId, checkoutId } },
      line_items: orders.map((order) => ({
        quantity: 1,
        price_data: {
          currency: CURRENCY,
          unit_amount: toStripeAmount(order.total),
          product_data: {
            name: `${storeName.get(String(order.store)) ?? "GreenBasket"} order ${order.orderNumber}`,
            description: `${order.items.length} product(s), delivery included`,
          },
        },
      })),
      success_url: `${clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/payment/cancel?tran_id=${transaction.tranId}`,
      expires_at: Math.floor(Date.now() / 1000) + SESSION_MINUTES * 60,
    });

    transaction.stripeSessionId = session.id;
    await transaction.save();
    return { tranId: transaction.tranId, paymentUrl: session.url };
  } catch (error) {
    await closeTransaction(transaction.tranId, TRANSACTION_STATUS.FAILED, "Could not start Stripe Checkout");
    console.error("Stripe session error:", error.message);
    // In development, show Stripe's own reason so setup problems are easy to fix
    const detail = isProduction ? "" : ` (Stripe: ${error.message})`;
    throw ApiError.badRequest(`Could not start card payment. Please try again or choose cash on delivery.${detail}`);
  }
}

// Step 2 (webhook or success page): Stripe says the session is paid.
// Never trusted blindly: amount, currency and our tranId must all match.
// Safe to call many times: only the first call changes anything.
export async function markPaid(session) {
  const tranId = session.metadata?.tranId;
  const transaction = tranId ? await Transaction.findOne({ tranId }) : null;
  if (!transaction) throw ApiError.notFound("Payment record not found");

  const matches =
    session.payment_status === "paid" &&
    session.currency === CURRENCY &&
    session.amount_total === toStripeAmount(transaction.amount) &&
    session.id === transaction.stripeSessionId;
  if (!matches) {
    console.error(`Stripe session ${session.id} does not match transaction ${tranId}`);
    return transaction;
  }

  const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  const updated = await Transaction.findOneAndUpdate(
    { _id: transaction._id, status: TRANSACTION_STATUS.PENDING },
    {
      $set: {
        status: TRANSACTION_STATUS.SUCCESS,
        paymentStatus: PAYMENT_STATUS.PAID,
        paymentIntentId: paymentIntentId ?? null,
        paidAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );
  if (!updated) return Transaction.findById(transaction._id); // already handled

  const orders = await Order.find({ _id: { $in: updated.orders } });
  for (const order of orders) {
    order.paymentStatus = PAYMENT_STATUS.PAID;
    order.isPlaced = true;
    order.statusHistory.push({ status: ORDER_STATUS.PENDING, note: "Card payment received", by: updated.customer });
    await order.save();
  }

  // Take only the bought products out of the cart (the customer may have added more since)
  const bought = orders.flatMap((o) => o.items.map((i) => i.product));
  await Cart.updateOne({ user: updated.customer }, { $pull: { items: { product: { $in: bought } } } });
  return updated;
}

// Payment did not happen (cancelled, expired, failed): close the transaction,
// give the stock back and cancel the hidden orders. The cart stays as it was.
export async function closeTransaction(tranId, status, reason) {
  const transaction = await Transaction.findOneAndUpdate(
    { tranId, status: TRANSACTION_STATUS.PENDING },
    { $set: { status, failureReason: reason } },
    { returnDocument: "after" },
  );
  if (!transaction) return Transaction.findOne({ tranId });

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const orders = await Order.find({ _id: { $in: transaction.orders }, isPlaced: false }).session(session);
      for (const order of orders) {
        if (order.stockReserved) {
          await returnStock(order, session);
          order.stockReserved = false;
        }
        order.orderStatus = ORDER_STATUS.CANCELLED;
        order.statusHistory.push({ status: ORDER_STATUS.CANCELLED, note: reason });
        await order.save({ session });
      }
    });
  } finally {
    await session.endSession();
  }
  return transaction;
}

// Stripe webhook payment_intent.payment_failed: a card was declined on the
// payment page. The customer can still try another card there, so the payment
// stays open. We only remember why it was declined.
export async function noteDecline(paymentIntent) {
  const tranId = paymentIntent.metadata?.tranId;
  if (!tranId) return;
  await Transaction.updateOne(
    { tranId, status: TRANSACTION_STATUS.PENDING },
    { $set: { declineReason: paymentIntent.last_payment_error?.message || "Your card was declined." } },
  );
}

// Closes an unpaid payment. After a declined card it counts as Failed,
// otherwise as Cancelled with the given reason.
async function closeUnpaid(tranId, reason, declineFromStripe) {
  const transaction = await Transaction.findOne({ tranId }).select("declineReason").lean();
  const decline = declineFromStripe || transaction?.declineReason;
  return decline
    ? closeTransaction(tranId, TRANSACTION_STATUS.FAILED, decline)
    : closeTransaction(tranId, TRANSACTION_STATUS.CANCELLED, reason);
}

// Ends an unpaid card checkout: expires the Stripe session so the old payment
// page cannot be paid any more, then gives the stock back.
// If the customer paid at the very last second, the payment wins.
async function endOpenTransaction(transaction, reason) {
  let decline = "";
  if (stripe && transaction.stripeSessionId) {
    // Ask before expiring: was a card declined on the payment page?
    const open = await stripe.checkout.sessions.retrieve(transaction.stripeSessionId, { expand: ["payment_intent"] });
    decline = open.payment_intent?.last_payment_error?.message ?? "";
    try {
      await stripe.checkout.sessions.expire(transaction.stripeSessionId);
    } catch {
      // Already expired or completed: the check below decides
    }
    const session = await stripe.checkout.sessions.retrieve(transaction.stripeSessionId);
    if (session.status === "complete" && session.payment_status === "paid") return markPaid(session);
  }
  return closeUnpaid(transaction.tranId, reason, decline);
}

export async function cancelByCustomer({ tranId, userId }) {
  const transaction = await Transaction.findOne({ tranId, customer: userId });
  if (!transaction) throw ApiError.notFound("Payment not found");
  if (transaction.status !== TRANSACTION_STATUS.PENDING) return transaction;
  return endOpenTransaction(transaction, "Payment cancelled by customer");
}

// A customer starts a new checkout while an older card checkout is still open
export async function cancelOpenCheckouts(userId, reason) {
  const open = await Transaction.find({ customer: userId, status: TRANSACTION_STATUS.PENDING });
  for (const transaction of open) await endOpenTransaction(transaction, reason);
}

// Asks Stripe directly what happened to a session (used by the success page)
export async function refreshFromStripe(transaction) {
  if (!stripe || !transaction.stripeSessionId) return transaction;
  const session = await stripe.checkout.sessions.retrieve(transaction.stripeSessionId);
  return applySession(session);
}

export async function applySession(session) {
  if (session.status === "complete" && session.payment_status === "paid") return markPaid(session);
  if (session.status === "expired") {
    return closeUnpaid(session.metadata?.tranId, "Payment time ran out");
  }
  return Transaction.findOne({ tranId: session.metadata?.tranId });
}
