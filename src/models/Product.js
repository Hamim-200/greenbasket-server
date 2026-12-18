import mongoose from "mongoose";
import { PRODUCT_UNITS } from "../constants/index.js";

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 1500 },
    image: { type: String, required: true },
    imagePublicId: { type: String, default: "" }, // Cloudinary id, used to delete old images
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
    store: { type: mongoose.Schema.Types.ObjectId, ref: "Store", required: true },
    unit: { type: String, enum: PRODUCT_UNITS, default: "piece" },
    price: { type: Number, required: true, min: 1 },
    discountPrice: {
      type: Number,
      default: null,
      min: 1,
      validate: {
        validator(value) {
          return value == null || value < this.price;
        },
        message: "Discount price must be lower than the regular price",
      },
    },
    stock: { type: Number, required: true, min: 0, default: 0 },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    // Derived fields so we can filter and sort in MongoDB.
    // They are recalculated on every save(); always update products with save().
    finalPrice: { type: Number, min: 0 },
    discountPercent: { type: Number, min: 0, max: 100, default: 0 },
  },
  { timestamps: true },
);

productSchema.pre("save", function computeDerived() {
  const hasDiscount = this.discountPrice != null && this.discountPrice < this.price;
  if (!hasDiscount) this.discountPrice = null;
  this.finalPrice = hasDiscount ? this.discountPrice : this.price;
  this.discountPercent = hasDiscount ? Math.round(((this.price - this.discountPrice) / this.price) * 100) : 0;
});

productSchema.index({ name: "text", description: "text" });
productSchema.index({ store: 1, isActive: 1 });
productSchema.index({ category: 1, isActive: 1, finalPrice: 1 });
productSchema.index({ isFeatured: 1, isActive: 1 });
productSchema.index({ discountPercent: -1 });
productSchema.index({ store: 1, name: 1 }, { unique: true });

productSchema.virtual("inStock").get(function inStock() {
  return this.stock > 0;
});

productSchema.set("toJSON", { virtuals: true });
productSchema.set("toObject", { virtuals: true });

export const Product = mongoose.models.Product || mongoose.model("Product", productSchema);
