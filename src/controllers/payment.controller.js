import { TRANSACTION_STATUS } from "../constants/index.js";
import { env } from "../config/env.js";
import { stripe } from "../lib/stripe.js";
import { Order, Transaction } from "../models/index.js";
import { applySession, cancelByCustomer, closeTransaction, markPaid, noteDecline, refreshFromStripe } from "../services/payment.service.js";
import { ApiError } from "../utils/ApiError.js";
import { sendSuccess } from "../utils/response.js";

async function paymentResult(transaction) {
  const orders = await Order.find({ _id: { $in: transaction.orders } })
    .select("orderNumber total orderStatus paymentStatus store")
    .populate("store", "name")
    .lean();
  return {
    tranId: transaction.tranId,
    status: transaction.status,
    amount: transaction.amount,
    paidAt: transaction.paidAt,
    failureReason: transaction.failureReason,
    orders,
  };
}

// POST /api/payment/webhook (raw body). Stripe calls this, not the browser.
// The signature proves the event really comes from Stripe.
export async function stripeWebhook(req, res) {
  if (!stripe || !env.stripeWebhookSecret) throw ApiError.badRequest("Stripe is not configured");

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers["stripe-signature"], env.stripeWebhookSecret);
  } catch (error) {
    throw ApiError.badRequest(`Webhook signature check failed: ${error.message}`);
  }

  const session = event.data.object;
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      if (session.payment_status === "paid") await markPaid(session);
      break;
    case "checkout.session.async_payment_failed":
      await closeTransaction(session.metadata?.tranId, TRANSACTION_STATUS.FAILED, "Payment failed");
      break;
    case "checkout.session.expired":
      await applySession(session);
      break;
    case "payment_intent.payment_failed":
      await noteDecline(event.data.object);
      break;
    default:
      break; // other events are not used
  }
  res.json({ received: true });
}

// GET /api/payment/confirm?session_id=cs_test_...
// The success page calls this. We ask Stripe ourselves instead of trusting the redirect.
export async function confirmPayment(req, res) {
  const { session_id: sessionId } = req.valid.query;
  const transaction = await Transaction.findOne({ stripeSessionId: sessionId, customer: req.user._id });
  if (!transaction) throw ApiError.notFound("Payment not found");

  const fresh = transaction.status === TRANSACTION_STATUS.PENDING ? await refreshFromStripe(transaction) : transaction;
  const data = await paymentResult(fresh);
  const message =
    data.status === TRANSACTION_STATUS.SUCCESS ? "Payment successful" : data.status === TRANSACTION_STATUS.PENDING ? "Payment is still processing" : "Payment was not completed";
  sendSuccess(res, { data, message });
}

// POST /api/payment/cancel { tranId } -> the cancel page calls this
export async function cancelPayment(req, res) {
  const transaction = await cancelByCustomer({ tranId: req.valid.body.tranId, userId: req.user._id });
  const data = await paymentResult(transaction);
  sendSuccess(res, { data, message: data.status === TRANSACTION_STATUS.SUCCESS ? "This payment was already completed" : data.status === TRANSACTION_STATUS.FAILED ? "Payment failed" : "Payment cancelled" });
}
