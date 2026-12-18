import mongoose from "mongoose";
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } from "../constants/index.js";

// Items are a snapshot: if a manager edits a product later,
// past orders still show what the customer actually bought.
const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    image: { type: String, default: "" },
    unit: { type: String, default: "" },
    price: { type: Number, required: true }, // regular price at purchase
    finalPrice: { type: Number, required: true }, // price actually charged per unit
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true },
  },
  { _id: false },
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: Object.values(ORDER_STATUS), required: true },
    note: { type: String, default: "" },
    by: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true }, // GB-YYMMDD-XXXXX
    checkoutId: { type: String, required: true, index: true }, // shared by all store orders of one checkout
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    store: { type: mongoose.Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    items: { type: [orderItemSchema], validate: [(v) => v.length > 0, "An order needs at least one item"] },
    delivery: {
      name: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      address: { type: String, required: true, trim: true },
      note: { type: String, trim: true, default: "" },
    },
    subtotal: { type: Number, required: true, min: 0 }, // sum of regular prices
    discount: { type: Number, required: true, min: 0, default: 0 },
    deliveryCharge: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, enum: Object.values(PAYMENT_METHOD), required: true },
    paymentStatus: { type: String, enum: Object.values(PAYMENT_STATUS), default: PAYMENT_STATUS.UNPAID },
    orderStatus: { type: String, enum: Object.values(ORDER_STATUS), default: ORDER_STATUS.PENDING, index: true },
    statusHistory: { type: [statusHistorySchema], default: [] },
    transaction: { type: mongoose.Schema.Types.ObjectId, ref: "Transaction", default: null },
    // True once stock has been taken for this order (COD at placement, online after payment).
    stockReserved: { type: Boolean, default: false },
    // Online orders stay hidden from managers until payment succeeds.
    isPlaced: { type: Boolean, default: true },
  },
  { timestamps: true },
);

orderSchema.index({ store: 1, createdAt: -1 });
orderSchema.index({ customer: 1, createdAt: -1 });

export const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);
