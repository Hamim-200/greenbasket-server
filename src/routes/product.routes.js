import { Router } from "express";
import { featuredProducts, getProduct, listProducts, offerProducts } from "../controllers/product.controller.js";
import { validate } from "../middlewares/validate.js";
import { idParams } from "../validations/common.js";
import { limitQuery, productListQuery } from "../validations/product.validation.js";

const router = Router();

// Fixed paths must come before "/:id".
router.get("/", validate({ query: productListQuery }), listProducts);
router.get("/featured", validate({ query: limitQuery }), featuredProducts);
router.get("/offers", validate({ query: limitQuery }), offerProducts);
router.get("/:id", validate({ params: idParams }), getProduct);

export default router;
