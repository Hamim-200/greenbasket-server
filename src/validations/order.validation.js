import { z } from "zod";
import { ORDER_STATUS, PAYMENT_METHOD } from "../constants/index.js";
import { pageQuery } from "./common.js";

export const deliveryBody = z.object({
  name: z.string().trim().min(2, "Please enter the receiver's name").max(60),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?880|0)1[3-9]\d{8}$/, "Enter a valid Bangladeshi phone number, e.g. 01712345678"),
  address: z.string().trim().min(10, "Please enter the full delivery address").max(250),
  note: z.string().trim().max(200).optional().default(""),
});

export const checkoutBody = z
  .object({
    delivery: deliveryBody,
    paymentMethod: z.enum(Object.values(PAYMENT_METHOD), { message: "Choose a payment method" }),
  })
  .strict();

export const myOrdersQuery = z.object({
  status: z.enum(Object.values(ORDER_STATUS)).optional(),
  ...pageQuery,
  limit: z.coerce.number().int().min(1).max(50).default(10),
});
