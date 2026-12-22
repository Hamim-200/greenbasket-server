import { Router } from "express";
import { cancelMyOrder, checkout, getMyOrder, myOrders, previewOrder } from "../controllers/order.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { idParams } from "../validations/common.js";
import { checkoutBody, myOrdersQuery } from "../validations/order.validation.js";

const router = Router();
router.use(requireAuth, requireRole("customer"));

router.get("/preview", previewOrder);
router.post("/checkout", validate({ body: checkoutBody }), checkout);
router.get("/my", validate({ query: myOrdersQuery }), myOrders);
router.get("/:id", validate({ params: idParams }), getMyOrder);
router.patch("/:id/cancel", validate({ params: idParams }), cancelMyOrder);

export default router;
