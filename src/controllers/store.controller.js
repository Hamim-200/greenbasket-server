import mongoose from "mongoose";
import { Product, Store } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";
import { sendSuccess } from "../utils/response.js";

const PUBLIC_STORE_FIELDS = "name slug address description logo phone createdAt";

// GET /api/stores -> active stores with their public product count
export async function listStores(_req, res) {
  const stores = await Store.find({ isActive: true }).sort({ name: 1 }).select(PUBLIC_STORE_FIELDS).lean();

  const counts = await Product.aggregate([
    { $match: { isActive: true, store: { $in: stores.map((s) => s._id) } } },
    { $group: { _id: "$store", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  const data = stores.map((s) => ({ ...s, productCount: countMap.get(String(s._id)) ?? 0 }));
  sendSuccess(res, { data, message: "Stores loaded" });
}

// GET /api/stores/:idOrSlug
export async function getStore(req, res) {
  const { idOrSlug } = req.params;
  const filter = mongoose.isValidObjectId(idOrSlug) && idOrSlug.length === 24 ? { _id: idOrSlug } : { slug: idOrSlug.toLowerCase() };
  const store = await Store.findOne({ ...filter, isActive: true }).select(PUBLIC_STORE_FIELDS).lean();
  if (!store) throw ApiError.notFound("Store not found");

  const productCount = await Product.countDocuments({ store: store._id, isActive: true });
  sendSuccess(res, { data: { ...store, productCount }, message: "Store loaded" });
}
