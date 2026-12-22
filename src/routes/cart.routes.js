import { Router } from "express";
import { addItem, clearCart, getCart, removeItem, updateItem } from "../controllers/cart.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { addItemBody, productIdParams, updateItemBody } from "../validations/cart.validation.js";

// Only customers have a cart
const router = Router();
router.use(requireAuth, requireRole("customer"));

router.get("/", getCart);
router.delete("/", clearCart);
router.post("/items", validate({ body: addItemBody }), addItem);
router.patch("/items/:productId", validate({ params: productIdParams, body: updateItemBody }), updateItem);
router.delete("/items/:productId", validate({ params: productIdParams }), removeItem);

export default router;
