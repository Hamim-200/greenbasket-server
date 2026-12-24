import mongoose from "mongoose";
import { CURRENCY, PAYMENT_STATUS, TRANSACTION_STATUS } from "../constants/index.js";

const transactionSchema = new mongoose.Schema(
  {
    tranId: { type: String, required: true, unique: true }, // our own id, e.g. TXN-...
    checkoutId: { type: String, required: true, index: true },
    orders: [{ type: mongoose.Schema.Types.ObjectId, ref: "Order" }],
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: CURRENCY },
    provider: { type: String, default: "stripe" },
    status: { type: String, enum: Object.values(TRANSACTION_STATUS), default: TRANSACTION_STATUS.PENDING, index: true },
    paymentStatus: { type: String, enum: Object.values(PAYMENT_STATUS), default: PAYMENT_STATUS.UNPAID },
    stripeSessionId: { type: String, default: null },
    paymentIntentId: { type: String, default: null },
    failureReason: { type: String, default: "" },
    declineReason: { type: String, default: "" }, // last declined card attempt, while the payment is still open
    paidAt: { type: Date, default: null },
  },
  { timestamps: true },
);

transactionSchema.index({ stripeSessionId: 1 }, { unique: true, partialFilterExpression: { stripeSessionId: { $type: "string" } } });

export const Transaction = mongoose.models.Transaction || mongoose.model("Transaction", transactionSchema);
