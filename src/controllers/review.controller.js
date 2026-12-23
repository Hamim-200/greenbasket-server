import { Review } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";
import { sendSuccess } from "../utils/response.js";

// Only these fields leave the server. This list is public, so never add the
// customer's email, phone or user id here.
const toPublic = (review) => ({
  _id: review._id,
  rating: review.rating,
  text: review.text,
  area: review.area,
  name: review.customer?.name || "GreenBasket customer",
  image: review.customer?.image || "",
  createdAt: review.createdAt,
});

const CUSTOMER_FIELDS = "name image";

// GET /api/reviews?limit=12 -> newest reviews (public)
export async function listReviews(req, res) {
  const { limit } = req.valid.query;
  const [reviews, total] = await Promise.all([
    Review.find().sort({ createdAt: -1 }).limit(limit).populate("customer", CUSTOMER_FIELDS).lean(),
    Review.countDocuments(),
  ]);
  sendSuccess(res, { data: reviews.map(toPublic), message: "Reviews loaded", meta: { total } });
}

// GET /api/reviews/me -> the customer's own review, or null
export async function getMyReview(req, res) {
  const review = await Review.findOne({ customer: req.user._id }).populate("customer", CUSTOMER_FIELDS).lean();
  sendSuccess(res, { data: review ? toPublic(review) : null, message: "Your review loaded" });
}

// PUT /api/reviews/me { rating, text, area? } -> create it, or update the existing one
export async function saveMyReview(req, res) {
  const review = await Review.findOneAndUpdate(
    { customer: req.user._id },
    { $set: req.valid.body },
    { upsert: true, returnDocument: "after", runValidators: true },
  )
    .populate("customer", CUSTOMER_FIELDS)
    .lean();
  sendSuccess(res, { data: toPublic(review), message: "Thank you! Your review is on the homepage." });
}

// DELETE /api/reviews/me -> the customer removes their own review
export async function deleteMyReview(req, res) {
  const deleted = await Review.findOneAndDelete({ customer: req.user._id });
  if (!deleted) throw ApiError.notFound("You have not written a review yet");
  sendSuccess(res, { message: "Your review was removed" });
}

// DELETE /api/reviews/:id -> the admin removes a rude or fake review
export async function deleteReview(req, res) {
  const deleted = await Review.findByIdAndDelete(req.valid.params.id);
  if (!deleted) throw ApiError.notFound("Review not found");
  sendSuccess(res, { message: "Review removed" });
}
