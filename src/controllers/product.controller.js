import { Product } from "../models/index.js";
import {
  activeStoreIds,
  PRODUCT_POPULATE,
  PUBLIC_PRODUCT_FIELDS,
  resolveCategoryId,
  resolveStoreId,
  SORT_MAP,
} from "../services/catalog.service.js";
import { ApiError } from "../utils/ApiError.js";
import { escapeRegex } from "../utils/regex.js";
import { paginationMeta, sendSuccess } from "../utils/response.js";

// GET /api/products?q=&category=&store=&minPrice=&maxPrice=&onSale=&inStock=&sort=&page=&limit=
export async function listProducts(req, res) {
  const { q, category, store, minPrice, maxPrice, onSale, inStock, sort, page, limit } = req.valid.query;

  const filter = { isActive: true };

  if (store) filter.store = await resolveStoreId(store);
  else filter.store = { $in: await activeStoreIds() };

  if (category) filter.category = await resolveCategoryId(category);

  if (q) {
    // Case-insensitive "contains" search on name and description.
    // (A $text index exists too, but it only matches whole words.)
    const pattern = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ name: pattern }, { description: pattern }];
  }

  if (minPrice != null || maxPrice != null) {
    filter.finalPrice = {};
    if (minPrice != null) filter.finalPrice.$gte = minPrice;
    if (maxPrice != null) filter.finalPrice.$lte = maxPrice;
  }

  if (onSale) filter.discountPercent = { $gt: 0 };
  if (inStock) filter.stock = { $gt: 0 };

  const [items, total] = await Promise.all([
    Product.find(filter)
      .select(PUBLIC_PRODUCT_FIELDS)
      .populate(PRODUCT_POPULATE)
      .sort(SORT_MAP[sort])
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  sendSuccess(res, {
    data: items.map(withStockFlag),
    meta: paginationMeta({ page, limit, total }),
    message: total ? "Products loaded" : "No products match your filters",
  });
}

// GET /api/products/featured?limit=8
export async function featuredProducts(req, res) {
  const { limit } = req.valid.query;
  const items = await Product.find({ isActive: true, isFeatured: true, store: { $in: await activeStoreIds() } })
    .select(PUBLIC_PRODUCT_FIELDS)
    .populate(PRODUCT_POPULATE)
    .sort({ updatedAt: -1 })
    .limit(limit)
    .lean();
  sendSuccess(res, { data: items.map(withStockFlag), message: "Featured products loaded" });
}

// GET /api/products/offers?limit=8 -> biggest discounts first
export async function offerProducts(req, res) {
  const { limit } = req.valid.query;
  const items = await Product.find({
    isActive: true,
    discountPercent: { $gt: 0 },
    stock: { $gt: 0 },
    store: { $in: await activeStoreIds() },
  })
    .select(PUBLIC_PRODUCT_FIELDS)
    .populate(PRODUCT_POPULATE)
    .sort({ discountPercent: -1, createdAt: -1 })
    .limit(limit)
    .lean();
  sendSuccess(res, { data: items.map(withStockFlag), message: "Offers loaded" });
}

// GET /api/products/:id -> product plus up to 4 related products
export async function getProduct(req, res) {
  const storeIds = await activeStoreIds();
  const product = await Product.findOne({ _id: req.valid.params.id, isActive: true, store: { $in: storeIds } })
    .select(PUBLIC_PRODUCT_FIELDS)
    .populate([
      { path: "category", select: "name slug icon" },
      { path: "store", select: "name slug address logo phone" },
    ])
    .lean();

  if (!product) throw ApiError.notFound("Product not found");

  const related = await Product.find({
    _id: { $ne: product._id },
    category: product.category._id,
    isActive: true,
    store: { $in: storeIds },
  })
    .select(PUBLIC_PRODUCT_FIELDS)
    .populate(PRODUCT_POPULATE)
    .sort({ isFeatured: -1, createdAt: -1 })
    .limit(4)
    .lean();

  sendSuccess(res, {
    data: { product: withStockFlag(product), related: related.map(withStockFlag) },
    message: "Product loaded",
  });
}

function withStockFlag(p) {
  return { ...p, inStock: p.stock > 0, lowStock: p.stock > 0 && p.stock <= 10 };
}
