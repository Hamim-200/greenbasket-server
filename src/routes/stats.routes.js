import { Router } from "express";
import { adminStats } from "../controllers/admin-stats.controller.js";
import { managerStats } from "../controllers/manager-stats.controller.js";
import { customerStats } from "../controllers/stats.controller.js";
import { requireActive, requireAuth, requireRole } from "../middlewares/auth.js";
import { loadManagerStore } from "../middlewares/managerStore.js";
import { validate } from "../middlewares/validate.js";
import { salesQuery } from "../validations/manager.validation.js";

const router = Router();
router.get("/customer", requireAuth, requireRole("customer"), customerStats);
router.get("/manager", requireAuth, requireRole("manager"), requireActive, loadManagerStore, validate({ query: salesQuery }), managerStats);

router.get("/admin", requireAuth, requireRole("admin"), validate({ query: salesQuery }), adminStats);

export default router;
