import { Category, Product } from "../models/index.js";
import { activeStoreIds } from "../services/catalog.service.js";
import { sendSuccess } from "../utils/response.js";

// GET /api/categories  -> all categories with how many public products each has
export async function listCategories(_req, res) {
  const [categories, storeIds] = await Promise.all([
    Category.find().sort({ order: 1, name: 1 }).select("name slug description image icon").lean(),
    activeStoreIds(),
  ]);

  const counts = await Product.aggregate([
    { $match: { isActive: true, store: { $in: storeIds } } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  const data = categories.map((c) => ({ ...c, productCount: countMap.get(String(c._id)) ?? 0 }));
  sendSuccess(res, { data, message: "Categories loaded" });
}
