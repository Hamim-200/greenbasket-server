import { ROLES, USER_STATUS } from "../constants/index.js";
import { Product, Store, Transaction, User } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";
import { escapeRegex } from "../utils/regex.js";
import { paginationMeta, sendSuccess } from "../utils/response.js";

// GET /api/admin/managers?status=&q=&page=
export async function listManagers(req, res) {
  const { status, q, page, limit } = req.valid.query;
  const filter = { role: ROLES.MANAGER };
  if (status) filter.status = status;
  if (q) {
    const pattern = { $regex: escapeRegex(q), $options: "i" };
    const stores = await Store.find({ name: pattern }).select("manager").lean();
    filter.$or = [{ name: pattern }, { email: pattern }, { _id: { $in: stores.map((s) => s.manager).filter(Boolean) } }];
  }

  const [managers, total] = await Promise.all([
    User.find(filter)
      .select("name email image phone status createdAt")
      .sort({ status: -1, createdAt: -1 }) // pending first, then newest
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  // Each manager's store and its product count
  const ids = managers.map((m) => m._id);
  const stores = await Store.find({ manager: { $in: ids } }).select("name slug address isActive manager").lean();
  const counts = await Product.aggregate([
    { $match: { store: { $in: stores.map((s) => s._id) } } },
    { $group: { _id: "$store", count: { $sum: 1 } } },
  ]);
  const countOf = new Map(counts.map((c) => [String(c._id), c.count]));
  const storeOf = new Map(stores.map((s) => [String(s.manager), { ...s, productCount: countOf.get(String(s._id)) ?? 0 }]));

  const statusCounts = await User.aggregate([{ $match: { role: ROLES.MANAGER } }, { $group: { _id: "$status", count: { $sum: 1 } } }]);

  sendSuccess(res, {
    message: "Managers loaded",
    data: managers.map((m) => ({ ...m, store: storeOf.get(String(m._id)) ?? null })),
    meta: {
      ...paginationMeta({ page, limit, total }),
      counts: Object.fromEntries(statusCounts.map((c) => [c._id, c.count])),
    },
  });
}

// PATCH /api/admin/managers/:id/status { status: "active" | "inactive" }
// Active: the manager can work and the store shows in the shop.
// Inactive: the manager is logged out everywhere and the store is hidden.
export async function setManagerStatus(req, res) {
  const { status } = req.valid.body;
  const manager = await User.findOne({ _id: req.valid.params.id, role: ROLES.MANAGER });
  if (!manager) throw ApiError.notFound("Store manager not found");

  await User.updateOne({ _id: manager._id }, { $set: { status, updatedAt: new Date() } });
  const store = await Store.findOneAndUpdate(
    { manager: manager._id },
    { $set: { isActive: status === USER_STATUS.ACTIVE } },
    { returnDocument: "after" },
  ).lean();
  if (status === USER_STATUS.INACTIVE) {
    await User.db.collection("session").deleteMany({ userId: manager._id });
  }

  const verb = status === USER_STATUS.ACTIVE ? "activated" : "deactivated";
  sendSuccess(res, {
    message: `${manager.name} ${verb}${store ? `. ${store.name} is now ${store.isActive ? "visible in" : "hidden from"} the shop` : ""}`,
    data: { _id: manager._id, status, store },
  });
}

// GET /api/admin/transactions?status=&q=&page=
export async function listTransactions(req, res) {
  const { status, q, page, limit } = req.valid.query;
  const filter = {};
  if (status) filter.status = status;
  if (q) {
    const pattern = { $regex: escapeRegex(q), $options: "i" };
    const customers = await User.find({ $or: [{ name: pattern }, { email: pattern }] }).select("_id").limit(50).lean();
    filter.$or = [{ tranId: pattern }, { checkoutId: pattern }, { customer: { $in: customers.map((c) => c._id) } }];
  }

  const [transactions, total, totals] = await Promise.all([
    Transaction.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("customer", "name email")
      .populate({ path: "orders", select: "orderNumber total store", populate: { path: "store", select: "name" } })
      .select("-stripeSessionId") // internal Stripe ids are not needed in the browser
      .lean(),
    Transaction.countDocuments(filter),
    Transaction.aggregate([{ $group: { _id: "$status", count: { $sum: 1 }, amount: { $sum: "$amount" } } }]),
  ]);

  sendSuccess(res, {
    message: "Transactions loaded",
    data: transactions,
    meta: { ...paginationMeta({ page, limit, total }), totals: Object.fromEntries(totals.map((t) => [t._id, { count: t.count, amount: t.amount }])) },
  });
}
