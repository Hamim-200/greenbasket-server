import { Router } from "express";
import { getStore, listStores } from "../controllers/store.controller.js";

const router = Router();
router.get("/", listStores);
router.get("/:idOrSlug", getStore);
export default router;
