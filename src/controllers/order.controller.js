import { PAYMENT_METHOD } from "../constants/index.js";
import { env } from "../config/env.js";
import { isStripeReady } from "../lib/stripe.js";
import { cancelOpenCheckouts, startCardPayment } from "../services/payment.service.js";
import { Order } from "../models/index.js";
import { buildCart } from "../services/cart.service.js";
import { cancelByCustomer, placeOrders } from "../services/order.service.js";
import { ApiError } from "../utils/ApiError.js";
import { paginationMeta, sendSuccess } from "../utils/response.js";

// GET /api/orders/preview -> what checkout will create (one order per store)
export async function previewOrder(req, res) {
  const cart = await buildCart(req.user._id);
  if (!cart.items.length) throw ApiError.badRequest("Your cart is empty");
  sendSuccess(res, { data: cart, message: "Checkout preview" });
}

// POST /api/orders/checkout { delivery, paymentMethod }
// Cash on delivery -> orders are placed now.
// Card -> orders wait, and the customer is sent to Stripe Checkout (data.paymentUrl).
export async function checkout(req, res) {
  const { delivery, paymentMethod } = req.valid.body;
  const isCard = paymentMethod === PAYMENT_METHOD.ONLINE;
  if (isCard && !isStripeReady()) throw ApiError.badRequest("Card payment is not set up yet. Please choose cash on delivery.");

  // An unfinished card checkout still holds stock: give it back first
  await cancelOpenCheckouts(req.user._id, "Replaced by a new checkout");

  const result = await placeOrders({ user: req.user, delivery, paymentMethod, minTotal: isCard ? env.stripeMinBdt : 0 });
  const summary = {
    checkoutId: result.checkoutId,
    total: result.cart.summary.total,
    orders: result.orders.map((o) => ({ _id: o._id, orderNumber: o.orderNumber, total: o.total })),
  };

  if (!isCard) {
    return sendSuccess(res, {
      status: 201,
      message: result.orders.length > 1 ? `${result.orders.length} orders placed, one for each store` : "Order placed",
      data: summary,
    });
  }

  const payment = await startCardPayment({ user: req.user, checkoutId: result.checkoutId, orders: result.orders, cart: result.cart });
  sendSuccess(res, { status: 201, message: "Redirecting to secure payment", data: { ...summary, ...payment } });
}

// GET /api/orders/my?status=&page=&limit=
export async function myOrders(req, res) {
  const { status, page, limit } = req.valid.query;
  const filter = { customer: req.user._id, isPlaced: true };
  if (status) filter.orderStatus = status;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("store", "name slug phone")
      .lean(),
    Order.countDocuments(filter),
  ]);
  sendSuccess(res, { data: orders, meta: paginationMeta({ page, limit, total }), message: "Orders loaded" });
}

// GET /api/orders/:id (own order only)
export async function getMyOrder(req, res) {
  const order = await Order.findOne({ _id: req.valid.params.id, customer: req.user._id, isPlaced: true })
    .populate("store", "name slug phone address")
    .lean();
  if (!order) throw ApiError.notFound("Order not found");
  sendSuccess(res, { data: order, message: "Order loaded" });
}

// PATCH /api/orders/:id/cancel
export async function cancelMyOrder(req, res) {
  const order = await cancelByCustomer({ orderId: req.valid.params.id, user: req.user });
  sendSuccess(res, { data: order, message: `Order ${order.orderNumber} cancelled` });
}
