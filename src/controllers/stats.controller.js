import { ORDER_STATUS } from "../constants/index.js";
import { Order } from "../models/index.js";
import { sendSuccess } from "../utils/response.js";

// GET /api/stats/customer -> numbers for the customer overview page
export async function customerStats(req, res) {
  const match = { customer: req.user._id, isPlaced: true };

  const [byStatus, recentOrders, spent] = await Promise.all([
    Order.aggregate([{ $match: match }, { $group: { _id: "$orderStatus", count: { $sum: 1 } } }]),
    Order.find(match).sort({ createdAt: -1 }).limit(5).populate("store", "name").select("orderNumber store total orderStatus paymentMethod paymentStatus createdAt items").lean(),
    Order.aggregate([
      { $match: { ...match, orderStatus: ORDER_STATUS.DELIVERED } },
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]),
  ]);

  const count = (status) => byStatus.find((s) => s._id === status)?.count ?? 0;
  const totalOrders = byStatus.reduce((n, s) => n + s.count, 0);
  const completed = count(ORDER_STATUS.DELIVERED);
  const cancelled = count(ORDER_STATUS.CANCELLED);

  sendSuccess(res, {
    message: "Customer stats loaded",
    data: {
      totalOrders,
      pendingOrders: count(ORDER_STATUS.PENDING),
      activeOrders: totalOrders - completed - cancelled, // anything still on its way
      completedOrders: completed,
      cancelledOrders: cancelled,
      totalSpent: spent[0]?.total ?? 0,
      recentOrders,
    },
  });
}
