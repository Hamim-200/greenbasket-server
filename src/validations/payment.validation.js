import { z } from "zod";

export const confirmQuery = z.object({
  session_id: z.string().trim().regex(/^cs_(test|live)_[A-Za-z0-9]+$/, "Invalid payment session"),
});

export const cancelBody = z.object({ tranId: z.string().trim().regex(/^TXN-\d{6}-[A-Z0-9]{10}$/, "Invalid payment id") }).strict();
