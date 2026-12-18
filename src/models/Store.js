import mongoose from "mongoose";
import { slugify } from "../utils/slugify.js";

const storeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    address: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 500, default: "" },
    logo: { type: String, default: "" },
    phone: { type: String, trim: true, default: "" },
    // One manager = one store. Optional so demo stores can exist before
    // their demo manager accounts are created in the auth batch.
    manager: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    // A store is visible to customers only when its manager is approved.
    isActive: { type: Boolean, default: false },
  },
  { timestamps: true },
);

storeSchema.index({ manager: 1 }, { unique: true, partialFilterExpression: { manager: { $type: "objectId" } } });

storeSchema.pre("validate", function setSlug() {
  if (!this.slug && this.name) this.slug = slugify(this.name);
});

export const Store = mongoose.models.Store || mongoose.model("Store", storeSchema);
