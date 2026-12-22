import { Router } from "express";
import { cancelPayment, confirmPayment } from "../controllers/payment.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { cancelBody, confirmQuery } from "../validations/payment.validation.js";

// The webhook is mounted separately in app.js because it needs the raw body
const router = Router();
router.use(requireAuth, requireRole("customer"));

router.get("/confirm", validate({ query: confirmQuery }), confirmPayment);
router.post("/cancel", validate({ body: cancelBody }), cancelPayment);

export default router;
