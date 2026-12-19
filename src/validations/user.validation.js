import { z } from "zod";

export const updateMeBody = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(60).optional(),
    image: z.union([z.url("Photo URL must be a valid link"), z.literal("")]).optional(),
    phone: z
      .string()
      .trim()
      .regex(/^(\+?880|0)1[3-9]\d{8}$|^$/, "Enter a valid Bangladeshi phone number, e.g. 01712345678")
      .optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });
