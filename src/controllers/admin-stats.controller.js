import { ORDER_STATUS, PAYMENT_STATUS, ROLES, USER_STATUS } from "../constants/index.js";
import { Order, Product, Store, Transaction, User } from "../models/index.js";
import { sendSuccess } from "../utils/response.js";

const DHAKA_TZ = "Asia/Dhaka";
const DAY = 24 * 60 * 60 * 1000;

// GET /api/stats/admin?days=7|30 -> numbers and charts for the whole platform
export async function adminStats(req, res) {
  const { days } = req.valid.query;
  const placed = { isPlaced: true };
  const since = new Date(Date.now() - days * DAY);

  const [users, stores, products, orders, revenue, daily, topStores, payments] = await Promise.all([
    User.aggregate([{ $group: { _id: { role: "$role", status: "$status" }, count: { $sum: 1 } } }]),
    Store.aggregate([{ $group: { _id: "$isActive", count: { $sum: 1 } } }]),
    Product.countDocuments(),
    Order.aggregate([{ $match: placed }, { $group: { _id: "$orderStatus", count: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { ...placed, paymentStatus: PAYMENT_STATUS.PAID } }, { $group: { _id: null, total: { $sum: "$total" } } }]),
    Order.aggregate([
      { $match: { ...placed, orderStatus: { $ne: ORDER_STATUS.CANCELLED }, createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: DHAKA_TZ } }, sales: { $sum: "$total" }, orders: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { ...placed, orderStatus: { $ne: ORDER_STATUS.CANCELLED } } },
      { $group: { _id: "$store", sales: { $sum: "$total" }, orders: { $sum: 1 } } },
      { $sort: { sales: -1 } },
      { $limit: 5 },
      { $lookup: { from: "stores", localField: "_id", foreignField: "_id", as: "store" } },
      { $project: { _id: 0, name: { $ifNull: [{ $first: "$store.name" }, "Deleted store"] }, sales: 1, orders: 1 } },
    ]),
    Transaction.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);

  const userCount = (role, status) => users.filter((u) => u._id.role === role && (!status || u._id.status === status)).reduce((n, u) => n + u.count, 0);
  const orderCount = (status) => orders.find((o) => o._id === status)?.count ?? 0;
  const byDay = new Map(daily.map((d) => [d._id, d]));
  const salesSeries = Array.from({ length: days }, (_, i) => {
    const date = new Date(Date.now() - (days - 1 - i) * DAY).toLocaleDateString("en-CA", { timeZone: DHAKA_TZ });
    return { date, sales: byDay.get(date)?.sales ?? 0, orders: byDay.get(date)?.orders ?? 0 };
  });

  sendSuccess(res, {
    message: "Admin stats loaded",
    data: {
      totalCustomers: userCount(ROLES.CUSTOMER),
      totalManagers: userCount(ROLES.MANAGER),
      pendingManagers: userCount(ROLES.MANAGER, USER_STATUS.PENDING),
      totalStores: stores.reduce((n, s) => n + s.count, 0),
      activeStores: stores.find((s) => s._id === true)?.count ?? 0,
      totalProducts: products,
      totalOrders: orders.reduce((n, o) => n + o.count, 0),
      pendingOrders: orderCount(ORDER_STATUS.PENDING),
      deliveredOrders: orderCount(ORDER_STATUS.DELIVERED),
      totalRevenue: revenue[0]?.total ?? 0,
      successfulPayments: payments.find((p) => p._id === "Success")?.count ?? 0,
      ordersByStatus: Object.values(ORDER_STATUS).map((status) => ({ status, count: orderCount(status) })),
      salesSeries,
      topStores,
    },
  });
}
