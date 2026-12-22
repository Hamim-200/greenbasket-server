import mongoose from "mongoose";
import { CUSTOMER_CANCELLABLE, ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } from "../constants/index.js";
import { Cart, Order, Product } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";
import { newCheckoutId, newOrderNumber } from "../utils/ids.js";
import { buildCart } from "./cart.service.js";

// Takes stock for every line, or nothing at all (all inside one transaction).
async function takeStock(lines, session) {
  for (const { product, quantity } of lines) {
    const result = await Product.updateOne(
      { _id: product._id, isActive: true, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } },
      { session },
    );
    if (result.modifiedCount !== 1) {
      throw ApiError.conflict(`${product.name} just ran low on stock. Please review your cart.`);
    }
  }
}

export async function returnStock(order, session) {
  for (const item of order.items) {
    await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } }, { session });
  }
}

// Turns the customer's cart into one order per store. Stock is taken now for
// both payment methods, so nobody can buy the same last item twice.
// Cash on delivery: the orders are placed and the cart is emptied right away.
// Card: the orders stay hidden (isPlaced false) until Stripe confirms the payment.
export async function placeOrders({ user, delivery, paymentMethod, minTotal = 0 }) {
  const cart = await buildCart(user._id);
  if (!cart.items.length) throw ApiError.badRequest("Your cart is empty");
  if (cart.summary.hasProblems) throw ApiError.badRequest("Some items in your cart need attention before you can check out");
  if (cart.summary.total < minTotal) {
    throw ApiError.badRequest(`Card payment needs a total of at least ৳${minTotal}. Please choose cash on delivery.`);
  }

  const checkoutId = newCheckoutId();
  const isCod = paymentMethod === PAYMENT_METHOD.COD;
  const session = await mongoose.startSession();
  let orders = [];

  try {
    await session.withTransaction(async () => {
      await takeStock(cart.items, session);

      const docs = cart.stores.map((group) => ({
        orderNumber: newOrderNumber(),
        checkoutId,
        customer: user._id,
        store: group.store._id,
        items: group.items.map((line) => ({
          product: line.product._id,
          name: line.product.name,
          image: line.product.image,
          unit: line.product.unit,
          price: line.product.price,
          finalPrice: line.product.finalPrice,
          quantity: line.quantity,
          lineTotal: line.lineTotal,
        })),
        delivery,
        subtotal: group.subtotal,
        discount: group.discount,
        deliveryCharge: group.deliveryCharge,
        total: group.total,
        paymentMethod,
        paymentStatus: PAYMENT_STATUS.UNPAID,
        orderStatus: ORDER_STATUS.PENDING,
        statusHistory: [{ status: ORDER_STATUS.PENDING, note: "Order placed", by: user._id }],
        stockReserved: true,
        isPlaced: isCod, // online orders become visible once paid
      }));

      orders = await Order.create(docs, { session, ordered: true });
      if (isCod) await Cart.updateOne({ user: user._id }, { $set: { items: [] } }, { session });
    });
  } finally {
    await session.endSession();
  }

  return { checkoutId, orders, cart };
}

// Customer cancels their own order while it is Pending or Confirmed.
export async function cancelByCustomer({ orderId, user }) {
  const session = await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const order = await Order.findOne({ _id: orderId, customer: user._id, isPlaced: true }).session(session);
      if (!order) throw ApiError.notFound("Order not found");
      if (!CUSTOMER_CANCELLABLE.includes(order.orderStatus)) {
        throw ApiError.badRequest(`This order is already ${order.orderStatus.toLowerCase()} and can no longer be cancelled`);
      }

      if (order.stockReserved) {
        await returnStock(order, session);
        order.stockReserved = false;
      }
      if (order.paymentStatus === PAYMENT_STATUS.PAID) order.paymentStatus = PAYMENT_STATUS.REFUND_PENDING;
      order.orderStatus = ORDER_STATUS.CANCELLED;
      order.statusHistory.push({ status: ORDER_STATUS.CANCELLED, note: "Cancelled by customer", by: user._id });
      updated = await order.save({ session });
    });
  } finally {
    await session.endSession();
  }
  return updated;
}
