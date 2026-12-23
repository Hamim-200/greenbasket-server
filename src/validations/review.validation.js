import { z } from "zod";

export const reviewBody = z
  .object({
    rating: z
      .number({ message: "Please choose a star rating" })
      .int("Please choose a star rating")
      .min(1, "Please choose a star rating")
      .max(5, "The highest rating is 5 stars"),
    text: z
      .string({ message: "Please write your review" })
      .trim()
      .min(10, "Please write at least 10 characters")
      .max(300, "Please keep your review under 300 characters"),
    area: z.string().trim().max(40, "Area can be at most 40 characters").optional().default(""),
  })
  .strict();

export const reviewsQuery = z.object({
  limit: z.coerce.number().int().min(1).max(24).default(12),
});
