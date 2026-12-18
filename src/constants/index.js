// Shared business constants. Keep these in sync with docs/PROJECT_ANALYSIS.md.

export const ROLES = Object.freeze({
  CUSTOMER: "customer",
  MANAGER: "manager",
  ADMIN: "admin",
});

export const USER_STATUS = Object.freeze({
  ACTIVE: "active",
  PENDING: "pending",
  INACTIVE: "inactive",
});

export const ORDER_STATUS = Object.freeze({
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  READY: "Ready for Delivery",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
});

// The order a store manager moves an order through.
export const ORDER_FLOW = [
  ORDER_STATUS.PENDING,
  ORDER_STATUS.CONFIRMED,
  ORDER_STATUS.PROCESSING,
  ORDER_STATUS.READY,
  ORDER_STATUS.OUT_FOR_DELIVERY,
  ORDER_STATUS.DELIVERED,
];

// A customer may cancel only while the order is in one of these.
export const CUSTOMER_CANCELLABLE = [ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED];

export const PAYMENT_METHOD = Object.freeze({ COD: "cod", ONLINE: "online" });

export const PAYMENT_STATUS = Object.freeze({
  UNPAID: "Unpaid",
  PAID: "Paid",
  REFUND_PENDING: "Refund pending",
});

export const TRANSACTION_STATUS = Object.freeze({
  PENDING: "Pending",
  SUCCESS: "Success",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
});

export const LOW_STOCK_LIMIT = 10;
export const DELIVERY_CHARGE = 60; // BDT per store order
export const FREE_DELIVERY_FROM = 1000; // BDT store subtotal
export const CURRENCY = "BDT";

export const PRODUCT_UNITS = ["kg", "500 g", "250 g", "g", "litre", "500 ml", "ml", "piece", "dozen", "pack", "bundle"];

export const PRODUCT_SORTS = ["newest", "price-asc", "price-desc", "discount", "name"];
