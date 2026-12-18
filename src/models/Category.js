import mongoose from "mongoose";
import { slugify } from "../utils/slugify.js";

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true, maxlength: 300, default: "" },
    image: { type: String, default: "" },
    icon: { type: String, default: "" }, // lucide icon name used by the client
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

categorySchema.pre("validate", function setSlug() {
  if (!this.slug && this.name) this.slug = slugify(this.name);
});

export const Category = mongoose.models.Category || mongoose.model("Category", categorySchema);
