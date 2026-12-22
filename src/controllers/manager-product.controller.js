import { LOW_STOCK_LIMIT } from "../constants/index.js";
import { deleteImage, isCloudinaryReady, uploadImage } from "../lib/cloudinary.js";
import { Category, Product } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";
import { escapeRegex } from "../utils/regex.js";
import { paginationMeta, sendSuccess } from "../utils/response.js";

const STOCK_FILTER = {
  all: {},
  available: { stock: { $gt: 0 } },
  low: { stock: { $gt: 0, $lte: LOW_STOCK_LIMIT } },
  out: { stock: 0 },
};

// Only products of the manager's own store (req.store comes from loadManagerStore)
const ownProduct = (req) => Product.findOne({ _id: req.valid.params.id, store: req.store._id });

async function ensureCategory(id) {
  if (!(await Category.exists({ _id: id }))) throw ApiError.badRequest("Choose a valid category");
}

// The image is either an uploaded file (sent to Cloudinary) or a link
async function resolveImage(req) {
  if (req.file) {
    if (!isCloudinaryReady()) throw ApiError.badRequest("Image upload is not set up. Paste an image link instead.");
    return uploadImage(req.file.buffer);
  }
  if (req.valid.body.imageUrl) return { url: req.valid.body.imageUrl, publicId: "" };
  return null;
}

// GET /api/manager/products?q=&stock=&page=
export async function listMyProducts(req, res) {
  const { q, stock, page, limit } = req.valid.query;
  const filter = { store: req.store._id, ...STOCK_FILTER[stock] };
  if (q) filter.name = { $regex: escapeRegex(q), $options: "i" };

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("category", "name slug")
      .lean(),
    Product.countDocuments(filter),
  ]);
  sendSuccess(res, { data: products, meta: paginationMeta({ page, limit, total }), message: "Products loaded" });
}

// GET /api/manager/products/:id
export async function getMyProduct(req, res) {
  const product = await ownProduct(req).populate("category", "name slug").lean();
  if (!product) throw ApiError.notFound("Product not found in your store");
  sendSuccess(res, { data: product, message: "Product loaded" });
}

// POST /api/manager/products (multipart/form-data, field "image")
export async function createProduct(req, res) {
  const { imageUrl: _ignored, ...fields } = req.valid.body;
  await ensureCategory(fields.category);
  const image = await resolveImage(req);
  if (!image) throw ApiError.badRequest("Please add a product image");

  try {
    const product = await Product.create({ ...fields, store: req.store._id, image: image.url, imagePublicId: image.publicId });
    sendSuccess(res, { status: 201, data: product, message: `${product.name} added to your store` });
  } catch (error) {
    await deleteImage(image.publicId); // don't leave an unused image behind
    if (error?.code === 11000) throw ApiError.conflict("Your store already has a product with this name");
    throw error;
  }
}

// PATCH /api/manager/products/:id (multipart/form-data, every field optional)
export async function updateProduct(req, res) {
  const product = await ownProduct(req);
  if (!product) throw ApiError.notFound("Product not found in your store");

  const { imageUrl: _ignored, ...fields } = req.valid.body;
  if (fields.category) await ensureCategory(fields.category);
  const image = await resolveImage(req);
  const oldPublicId = product.imagePublicId;

  Object.assign(product, fields);
  if (image) {
    product.image = image.url;
    product.imagePublicId = image.publicId;
  }

  try {
    await product.save(); // save() recalculates finalPrice and discountPercent
  } catch (error) {
    if (image) await deleteImage(image.publicId);
    if (error?.code === 11000) throw ApiError.conflict("Your store already has a product with this name");
    throw error;
  }
  if (image && oldPublicId) await deleteImage(oldPublicId);

  sendSuccess(res, { data: product, message: `${product.name} updated` });
}

// DELETE /api/manager/products/:id
// Past orders keep their own copy of name, price and image, so they are not affected.
export async function deleteProduct(req, res) {
  const product = await ownProduct(req);
  if (!product) throw ApiError.notFound("Product not found in your store");
  await product.deleteOne();
  await deleteImage(product.imagePublicId);
  sendSuccess(res, { data: { _id: product._id }, message: `${product.name} deleted` });
}
