import { Product } from "../models/index.js";
import { activeStoreExists, buildCart, getOrCreateCart, MAX_QTY_PER_ITEM } from "../services/cart.service.js";
import { ApiError } from "../utils/ApiError.js";
import { sendSuccess } from "../utils/response.js";

async function loadBuyableProduct(productId) {
  const product = await Product.findOne({ _id: productId, isActive: true }).select("name stock store").lean();
  if (!product || !(await activeStoreExists(product.store))) throw ApiError.notFound("This product is not available");
  if (product.stock <= 0) throw ApiError.badRequest(`${product.name} is out of stock`);
  return product;
}

// GET /api/cart
export async function getCart(req, res) {
  sendSuccess(res, { data: await buildCart(req.user._id), message: "Cart loaded" });
}

// POST /api/cart/items { productId, quantity } -> adds to any quantity already in the cart
export async function addItem(req, res) {
  const { productId, quantity } = req.valid.body;
  const product = await loadBuyableProduct(productId);
  const cart = await getOrCreateCart(req.user._id);

  const existing = cart.items.find((i) => String(i.product) === productId);
  const wanted = (existing?.quantity ?? 0) + quantity;
  const limit = Math.min(product.stock, MAX_QTY_PER_ITEM);
  if (wanted > limit) {
    throw ApiError.badRequest(
      existing ? `You already have ${existing.quantity} in your cart. Only ${limit} can be ordered.` : `Only ${limit} can be ordered`,
    );
  }

  if (existing) existing.quantity = wanted;
  else cart.items.push({ product: productId, quantity });
  await cart.save();

  sendSuccess(res, { data: await buildCart(req.user._id), message: `${product.name} added to cart`, status: 201 });
}

// PATCH /api/cart/items/:productId { quantity }
export async function updateItem(req, res) {
  const { productId } = req.valid.params;
  const { quantity } = req.valid.body;
  const cart = await getOrCreateCart(req.user._id);
  const item = cart.items.find((i) => String(i.product) === productId);
  if (!item) throw ApiError.notFound("This item is not in your cart");

  const product = await loadBuyableProduct(productId);
  if (quantity > product.stock) throw ApiError.badRequest(`Only ${product.stock} left in stock`);

  item.quantity = quantity;
  await cart.save();
  sendSuccess(res, { data: await buildCart(req.user._id), message: "Cart updated" });
}

// DELETE /api/cart/items/:productId
export async function removeItem(req, res) {
  const { productId } = req.valid.params;
  const cart = await getOrCreateCart(req.user._id);
  cart.items = cart.items.filter((i) => String(i.product) !== productId);
  await cart.save();
  sendSuccess(res, { data: await buildCart(req.user._id), message: "Item removed" });
}

// DELETE /api/cart
export async function clearCart(req, res) {
  const cart = await getOrCreateCart(req.user._id);
  cart.items = [];
  await cart.save();
  sendSuccess(res, { data: await buildCart(req.user._id), message: "Cart cleared" });
}
