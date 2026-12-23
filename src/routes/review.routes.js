import { Router } from "express";
import {
  deleteMyReview,
  deleteReview,
  getMyReview,
  listReviews,
  saveMyReview,
} from "../controllers/review.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { idParams } from "../validations/common.js";
import { reviewBody, reviewsQuery } from "../validations/review.validation.js";

const router = Router();

// Everyone can read reviews
router.get("/", validate({ query: reviewsQuery }), listReviews);

// A customer manages their own review. "/me" must stay above "/:id".
router.get("/me", requireAuth, requireRole("customer"), getMyReview);
router.put("/me", requireAuth, requireRole("customer"), validate({ body: reviewBody }), saveMyReview);
router.delete("/me", requireAuth, requireRole("customer"), deleteMyReview);

// The admin can remove any review
router.delete("/:id", requireAuth, requireRole("admin"), validate({ params: idParams }), deleteReview);

export default router;
