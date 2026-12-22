import { Router } from "express";
import { customerStats } from "../controllers/stats.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";

const router = Router();
router.get("/customer", requireAuth, requireRole("customer"), customerStats);

export default router;
