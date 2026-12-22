import mongoose from "mongoose";
import { ORDER_FLOW, ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } from "../constants/index.js";
import { Order } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";
import { returnStock } from "./order.service.js";

const CANCELLABLE = [ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED];

// Which statuses a manager may pick next: any later step, or Cancelled while still early
export function nextStatuses(current) {
  if (current === ORDER_STATUS.CANCELLED || current === ORDER_STATUS.DELIVERED) return [];
  const later = ORDER_FLOW.slice(ORDER_FLOW.indexOf(current) + 1);
  return CANCELLABLE.includes(current) ? [...later, ORDER_STATUS.CANCELLED] : later;
}

export async function changeStatus({ orderId, storeId, status, note, by }) {
  const session = await mongoose.startSession();
  let saved;
  try {
    await session.withTransaction(async () => {
      const order = await Order.findOne({ _id: orderId, store: storeId, isPlaced: true }).session(session);
      if (!order) throw ApiError.notFound("Order not found in your store");
      if (!nextStatuses(order.orderStatus).includes(status)) {
        throw ApiError.badRequest(`An order that is ${order.orderStatus} cannot be moved to ${status}`);
      }

      if (status === ORDER_STATUS.CANCELLED) {
        if (order.stockReserved) {
          await returnStock(order, session);
          order.stockReserved = false;
        }
        if (order.paymentStatus === PAYMENT_STATUS.PAID) order.paymentStatus = PAYMENT_STATUS.REFUND_PENDING;
      }
      // Cash on delivery: the rider collected the money at the door
      if (status === ORDER_STATUS.DELIVERED && order.paymentMethod === PAYMENT_METHOD.COD) {
        order.paymentStatus = PAYMENT_STATUS.PAID;
      }

      order.orderStatus = status;
      order.statusHistory.push({ status, note: note || (status === ORDER_STATUS.CANCELLED ? "Cancelled by the store" : ""), by });
      saved = await order.save({ session });
    });
  } finally {
    await session.endSession();
  }
  return saved;
}
