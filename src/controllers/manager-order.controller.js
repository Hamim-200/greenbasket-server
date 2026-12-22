import { Order, User } from "../models/index.js";
import { changeStatus, nextStatuses } from "../services/manager-order.service.js";
import { escapeRegex } from "../utils/regex.js";
import { paginationMeta, sendSuccess } from "../utils/response.js";

const withNext = (order) => ({ ...order, nextStatuses: nextStatuses(order.orderStatus) });

// GET /api/manager/orders?status=&q=&page=
// Unpaid card orders (isPlaced false) are not shown: they are not real orders yet.
export async function listStoreOrders(req, res) {
  const { status, q, page, limit } = req.valid.query;
  const filter = { store: req.store._id, isPlaced: true };
  if (status) filter.orderStatus = status;
  if (q) {
    const pattern = { $regex: escapeRegex(q), $options: "i" };
    const customers = await User.find({ $or: [{ name: pattern }, { email: pattern }] }).select("_id").limit(50).lean();
    filter.$or = [{ orderNumber: pattern }, { "delivery.name": pattern }, { "delivery.phone": pattern }, { customer: { $in: customers.map((c) => c._id) } }];
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("customer", "name email")
      .lean(),
    Order.countDocuments(filter),
  ]);
  sendSuccess(res, { data: orders.map(withNext), meta: paginationMeta({ page, limit, total }), message: "Orders loaded" });
}

// PATCH /api/manager/orders/:id/status { status, note? }
export async function updateOrderStatus(req, res) {
  const { status, note } = req.valid.body;
  const order = await changeStatus({ orderId: req.valid.params.id, storeId: req.store._id, status, note, by: req.user._id });
  await order.populate("customer", "name email");
  sendSuccess(res, { data: withNext(order.toObject()), message: `Order ${order.orderNumber} is now ${status}` });
}
