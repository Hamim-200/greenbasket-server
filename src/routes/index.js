import { Router } from "express";
import adminRoutes from "./admin.routes.js";
import aiRoutes from "./ai.routes.js";
import cartRoutes from "./cart.routes.js";
import categoryRoutes from "./category.routes.js";
import managerRoutes from "./manager.routes.js";
import orderRoutes from "./order.routes.js";
import paymentRoutes from "./payment.routes.js";
import productRoutes from "./product.routes.js";
import reviewRoutes from "./review.routes.js";
import statsRoutes from "./stats.routes.js";
import storeRoutes from "./store.routes.js";
import userRoutes from "./user.routes.js";

// All database-backed routes live here and are mounted at /api.
const router = Router();

router.use("/categories", categoryRoutes);
router.use("/stores", storeRoutes);
router.use("/products", productRoutes);
router.use("/users", userRoutes);
router.use("/cart", cartRoutes);
router.use("/orders", orderRoutes);
router.use("/payment", paymentRoutes);
router.use("/stats", statsRoutes);
router.use("/manager", managerRoutes);
router.use("/admin", adminRoutes);
router.use("/ai", aiRoutes);
router.use("/reviews", reviewRoutes);

export default router;
