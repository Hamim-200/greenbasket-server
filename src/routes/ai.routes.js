import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { chat } from "../controllers/ai.controller.js";
import { validate } from "../middlewares/validate.js";
import { chatBody } from "../validations/ai.validation.js";

// Open to everyone (visitors can ask too), but limited so the free Gemini quota lasts
const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, res) =>
    res.status(429).json({ success: false, message: "You're sending messages quickly. Please wait a minute and try again.", data: null }),
});

const router = Router();
router.post("/chat", chatLimiter, validate({ body: chatBody }), chat);

export default router;
