import { Router } from "express";
import categoryRoutes from "./category.routes.js";
import productRoutes from "./product.routes.js";
import storeRoutes from "./store.routes.js";
import userRoutes from "./user.routes.js";

// All database-backed routes live here and are mounted at /api.
const router = Router();

router.use("/categories", categoryRoutes);
router.use("/stores", storeRoutes);
router.use("/products", productRoutes);
router.use("/users", userRoutes);

export default router;
