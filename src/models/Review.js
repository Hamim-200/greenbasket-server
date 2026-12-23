import mongoose from "mongoose";

// A customer's review of GreenBasket itself (shown on the homepage).
// The name and photo are not copied here: they are read from the user, so
// they stay correct when the customer edits their profile.
const reviewSchema = new mongoose.Schema(
  {
    // unique: one review per customer. Writing again updates the same review.
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, required: true, trim: true, minlength: 10, maxlength: 300 },
    area: { type: String, trim: true, maxlength: 40, default: "" }, // e.g. "Dhanmondi"
  },
  { timestamps: true },
);

reviewSchema.index({ createdAt: -1 });

export const Review = mongoose.models.Review || mongoose.model("Review", reviewSchema);
