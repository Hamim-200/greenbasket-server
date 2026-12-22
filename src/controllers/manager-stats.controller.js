import { LOW_STOCK_LIMIT, ORDER_STATUS, PAYMENT_STATUS } from "../constants/index.js";
import { Order, Product } from "../models/index.js";
import { sendSuccess } from "../utils/response.js";

const DHAKA_TZ = "Asia/Dhaka";

// GET /api/stats/manager?days=7|30 -> overview cards and charts for the manager's own store
export async function managerStats(req, res) {
  const store = req.store._id;
  const { days } = req.valid.query;
  const placed = { store, isPlaced: true };
  const since = new Date(Date.now() - (days - 1) * 24 * 60 * 60 * 1000);
  since.setUTCHours(0, 0, 0, 0);

  const [stock, orders, sales, daily] = await Promise.all([
    Product.aggregate([
      { $match: { store } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          available: { $sum: { $cond: [{ $gt: ["$stock", 0] }, 1, 0] } },
          low: { $sum: { $cond: [{ $and: [{ $gt: ["$stock", 0] }, { $lte: ["$stock", LOW_STOCK_LIMIT] }] }, 1, 0] } },
          out: { $sum: { $cond: [{ $eq: ["$stock", 0] }, 1, 0] } },
        },
      },
    ]),
    Order.aggregate([{ $match: placed }, { $group: { _id: "$orderStatus", count: { $sum: 1 } } }]),
    // Sales = money actually received: card payments and delivered cash orders
    Order.aggregate([{ $match: { ...placed, paymentStatus: PAYMENT_STATUS.PAID } }, { $group: { _id: null, total: { $sum: "$total" } } }]),
    Order.aggregate([
      { $match: { ...placed, orderStatus: { $ne: ORDER_STATUS.CANCELLED }, createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: DHAKA_TZ } },
          sales: { $sum: "$total" },
          orders: { $sum: 1 },
        },
      },
    ]),
  ]);

  // Fill days with no orders with zeros so the chart has every day
  const byDay = new Map(daily.map((d) => [d._id, d]));
  const series = Array.from({ length: days }, (_, i) => {
    const date = new Date(Date.now() - (days - 1 - i) * 24 * 60 * 60 * 1000).toLocaleDateString("en-CA", { timeZone: DHAKA_TZ });
    return { date, sales: byDay.get(date)?.sales ?? 0, orders: byDay.get(date)?.orders ?? 0 };
  });

  const count = (status) => orders.find((o) => o._id === status)?.count ?? 0;
  const s = stock[0] ?? { total: 0, available: 0, low: 0, out: 0 };
  sendSuccess(res, {
    message: "Manager stats loaded",
    data: {
      store: { _id: req.store._id, name: req.store.name },
      totalProducts: s.total,
      availableProducts: s.available,
      lowStockProducts: s.low,
      outOfStockProducts: s.out,
      totalOrders: orders.reduce((n, o) => n + o.count, 0),
      pendingOrders: count(ORDER_STATUS.PENDING),
      completedOrders: count(ORDER_STATUS.DELIVERED),
      totalSales: sales[0]?.total ?? 0,
      ordersByStatus: Object.values(ORDER_STATUS).map((status) => ({ status, count: count(status) })),
      salesSeries: series,
    },
  });
}
