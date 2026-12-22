import { DELIVERY_CHARGE, FREE_DELIVERY_FROM } from "../constants/index.js";
import { Cart, Store } from "../models/index.js";

const PRODUCT_FIELDS = "name image unit price discountPrice finalPrice discountPercent stock isActive store category";

export const MAX_QTY_PER_ITEM = 50;

// Delivery is charged per store order and is free from FREE_DELIVERY_FROM.
export const deliveryFor = (itemsTotal) => (itemsTotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_CHARGE);

export async function getOrCreateCart(userId) {
  return (await Cart.findOne({ user: userId })) ?? Cart.create({ user: userId, items: [] });
}

// Loads the cart with fresh product data and works out every total.
// Nothing is trusted from the client: prices and stock always come from the database.
export async function buildCart(userId) {
  const cart = await Cart.findOne({ user: userId })
    .populate({
      path: "items.product",
      select: PRODUCT_FIELDS,
      populate: [
        { path: "store", select: "name slug address isActive" },
        { path: "category", select: "name slug" },
      ],
    })
    .lean();

  const groups = new Map();
  const items = [];
  let hasProblems = false;

  for (const item of cart?.items ?? []) {
    const product = item.product;
    if (!product) continue; // product was deleted: silently drop it

    let problem = null;
    if (!product.isActive || !product.store?.isActive) problem = "This product is no longer available";
    else if (product.stock <= 0) problem = "Out of stock";
    else if (item.quantity > product.stock) problem = `Only ${product.stock} left in stock`;
    if (problem) hasProblems = true;

    const line = {
      product: {
        _id: product._id,
        name: product.name,
        image: product.image,
        unit: product.unit,
        price: product.price,
        finalPrice: product.finalPrice,
        discountPercent: product.discountPercent,
        stock: product.stock,
        category: product.category,
      },
      quantity: item.quantity,
      lineSubtotal: product.price * item.quantity,
      lineTotal: product.finalPrice * item.quantity,
      problem,
    };
    items.push(line);

    const storeId = String(product.store._id);
    if (!groups.has(storeId)) {
      groups.set(storeId, { store: { _id: product.store._id, name: product.store.name, slug: product.store.slug, address: product.store.address }, items: [] });
    }
    groups.get(storeId).items.push(line);
  }

  const stores = [...groups.values()].map((group) => {
    const subtotal = group.items.reduce((sum, l) => sum + l.lineSubtotal, 0);
    const itemsTotal = group.items.reduce((sum, l) => sum + l.lineTotal, 0);
    const deliveryCharge = deliveryFor(itemsTotal);
    return {
      ...group,
      subtotal,
      discount: subtotal - itemsTotal,
      itemsTotal,
      deliveryCharge,
      total: itemsTotal + deliveryCharge,
      freeDeliveryGap: Math.max(0, FREE_DELIVERY_FROM - itemsTotal),
    };
  });

  const sum = (key) => stores.reduce((total, s) => total + s[key], 0);
  return {
    items,
    stores,
    summary: {
      itemCount: items.reduce((n, l) => n + l.quantity, 0),
      lineCount: items.length,
      subtotal: sum("subtotal"),
      discount: sum("discount"),
      deliveryCharge: sum("deliveryCharge"),
      total: sum("total"),
      hasProblems,
    },
  };
}

export async function activeStoreExists(storeId) {
  return Boolean(await Store.exists({ _id: storeId, isActive: true }));
}
