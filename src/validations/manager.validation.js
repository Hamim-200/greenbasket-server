import { z } from "zod";
import { ORDER_STATUS, PRODUCT_UNITS } from "../constants/index.js";
import { objectId, pageQuery } from "./common.js";

// multipart/form-data sends every field as text, so numbers and booleans are coerced
const money = z.coerce.number({ message: "Enter a number" }).positive("Must be more than 0").max(1_000_000);
const optionalMoney = z.preprocess((v) => (v === "" || v === "null" || v == null ? null : v), money.nullable());
const bool = z.preprocess((v) => v === true || v === "true" || v === "1", z.boolean());

const productFields = {
  name: z.string().trim().min(2, "Product name must be at least 2 characters").max(100),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(1500),
  category: objectId,
  unit: z.enum(PRODUCT_UNITS, { message: "Choose a unit" }),
  price: money,
  discountPrice: optionalMoney.optional(),
  stock: z.coerce.number({ message: "Enter a number" }).int("Stock must be a whole number").min(0).max(100_000),
  isFeatured: bool.optional(),
  isActive: bool.optional(),
  imageUrl: z.union([z.url("Image link must be a valid URL"), z.literal("")]).optional(),
};

const discountBelowPrice = (v) => v.discountPrice == null || v.price == null || v.discountPrice < v.price;
const discountMessage = { message: "Discount price must be lower than the regular price", path: ["discountPrice"] };

export const createProductBody = z.object(productFields).strict().refine(discountBelowPrice, discountMessage);
export const updateProductBody = z
  .object(productFields)
  .partial()
  .strict()
  .refine(discountBelowPrice, discountMessage);

export const managerProductsQuery = z.object({
  q: z.string().trim().max(80).optional(),
  stock: z.enum(["all", "available", "low", "out"]).default("all"),
  ...pageQuery,
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const managerOrdersQuery = z.object({
  status: z.enum(Object.values(ORDER_STATUS)).optional(),
  q: z.string().trim().max(80).optional(),
  ...pageQuery,
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const orderStatusBody = z
  .object({
    status: z.enum(Object.values(ORDER_STATUS), { message: "Choose a valid status" }),
    note: z.string().trim().max(200).optional(),
  })
  .strict();

export const salesQuery = z.object({ days: z.coerce.number().int().refine((d) => [7, 30].includes(d)).default(7) });
