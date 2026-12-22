import { Router } from "express";
import { listStoreOrders, updateOrderStatus } from "../controllers/manager-order.controller.js";
import { createProduct, deleteProduct, getMyProduct, listMyProducts, updateProduct } from "../controllers/manager-product.controller.js";
import { requireActive, requireAuth, requireRole } from "../middlewares/auth.js";
import { loadManagerStore } from "../middlewares/managerStore.js";
import { uploadProductImage } from "../middlewares/upload.js";
import { validate } from "../middlewares/validate.js";
import { idParams } from "../validations/common.js";
import {
  createProductBody,
  managerOrdersQuery,
  managerProductsQuery,
  orderStatusBody,
  updateProductBody,
} from "../validations/manager.validation.js";

// Every route: logged in, store manager, approved (active), and scoped to their own store
const router = Router();
router.use(requireAuth, requireRole("manager"), requireActive, loadManagerStore);

router.get("/products", validate({ query: managerProductsQuery }), listMyProducts);
router.post("/products", uploadProductImage, validate({ body: createProductBody }), createProduct);
router.get("/products/:id", validate({ params: idParams }), getMyProduct);
router.patch("/products/:id", uploadProductImage, validate({ params: idParams, body: updateProductBody }), updateProduct);
router.delete("/products/:id", validate({ params: idParams }), deleteProduct);

router.get("/orders", validate({ query: managerOrdersQuery }), listStoreOrders);
router.patch("/orders/:id/status", validate({ params: idParams, body: orderStatusBody }), updateOrderStatus);

export default router;
