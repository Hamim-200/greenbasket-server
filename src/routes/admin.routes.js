import { Router } from "express";
import { listManagers, listTransactions, setManagerStatus } from "../controllers/admin.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { managersQuery, managerStatusBody, transactionsQuery } from "../validations/admin.validation.js";
import { idParams } from "../validations/common.js";

const router = Router();
router.use(requireAuth, requireRole("admin"));

router.get("/managers", validate({ query: managersQuery }), listManagers);
router.patch("/managers/:id/status", validate({ params: idParams, body: managerStatusBody }), setManagerStatus);
router.get("/transactions", validate({ query: transactionsQuery }), listTransactions);

export default router;
