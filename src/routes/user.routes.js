import { Router } from "express";
import { getMe, updateMe } from "../controllers/user.controller.js";
import { requireAuth } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { updateMeBody } from "../validations/user.validation.js";

const router = Router();

router.use(requireAuth);
router.get("/me", getMe);
router.patch("/me", validate({ body: updateMeBody }), updateMe);

export default router;
