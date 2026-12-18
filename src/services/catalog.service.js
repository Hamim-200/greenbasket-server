import mongoose from "mongoose";
import { Category, Store } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";

const isObjectId = (value) => mongoose.isValidObjectId(value) && String(value).length === 24;

// Products are public only when the product is active AND its store is active.
export async function activeStoreIds() {
  return Store.find({ isActive: true }).distinct("_id");
}

// Accepts an id or a slug and returns the category id (404 if unknown).
export async function resolveCategoryId(idOrSlug) {
  const filter = isObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: String(idOrSlug).toLowerCase() };
  const category = await Category.findOne(filter).select("_id").lean();
  if (!category) throw ApiError.notFound("Category not found");
  return category._id;
}

export async function resolveStoreId(idOrSlug) {
  const filter = isObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: String(idOrSlug).toLowerCase() };
  const store = await Store.findOne({ ...filter, isActive: true }).select("_id").lean();
  if (!store) throw ApiError.notFound("Store not found");
  return store._id;
}

export const PUBLIC_PRODUCT_FIELDS =
  "name description image category store unit price discountPrice finalPrice discountPercent stock isFeatured createdAt";

export const PRODUCT_POPULATE = [
  { path: "category", select: "name slug icon" },
  { path: "store", select: "name slug address logo" },
];

export const SORT_MAP = {
  newest: { createdAt: -1, _id: -1 },
  "price-asc": { finalPrice: 1, _id: 1 },
  "price-desc": { finalPrice: -1, _id: -1 },
  discount: { discountPercent: -1, createdAt: -1 },
  name: { name: 1, _id: 1 },
};
