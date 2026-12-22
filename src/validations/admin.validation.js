import { z } from "zod";
import { TRANSACTION_STATUS, USER_STATUS } from "../constants/index.js";
import { pageQuery } from "./common.js";

export const managersQuery = z.object({
  status: z.enum(Object.values(USER_STATUS)).optional(),
  q: z.string().trim().max(80).optional(),
  ...pageQuery,
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const managerStatusBody = z
  .object({ status: z.enum([USER_STATUS.ACTIVE, USER_STATUS.INACTIVE], { message: "Status must be active or inactive" }) })
  .strict();

export const transactionsQuery = z.object({
  status: z.enum(Object.values(TRANSACTION_STATUS)).optional(),
  q: z.string().trim().max(80).optional(),
  ...pageQuery,
  limit: z.coerce.number().int().min(1).max(50).default(10),
});
