import { z } from "zod";
import { PRODUCT_SORTS } from "../constants/index.js";
import { objectId, pageQuery, queryBool } from "./common.js";

// category / store accept either a Mongo id or a slug.
const idOrSlug = z.string().trim().min(1).max(80);

export const productListQuery = z
  .object({
    q: z.string().trim().max(80).optional(),
    category: idOrSlug.optional(),
    store: idOrSlug.optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    onSale: queryBool.optional(),
    inStock: queryBool.optional(),
    sort: z.enum(PRODUCT_SORTS).default("newest"),
    ...pageQuery,
  })
  .refine((v) => v.minPrice == null || v.maxPrice == null || v.minPrice <= v.maxPrice, {
    message: "minPrice cannot be greater than maxPrice",
    path: ["minPrice"],
  });

export const limitQuery = z.object({
  limit: z.coerce.number().int().min(1).max(24).default(8),
});

export { objectId };
