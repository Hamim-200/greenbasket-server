import { z } from "zod";

const message = z.object({
  role: z.enum(["user", "model"]),
  text: z.string().trim().min(1, "Message is empty").max(2000),
});

// The browser sends the last few messages so the assistant remembers the conversation
export const chatBody = z
  .object({
    messages: z
      .array(message)
      .min(1)
      .max(10, "Only the last 10 messages can be sent")
      .refine((list) => list.at(-1)?.role === "user", { message: "The last message must be from you" })
      .refine((list) => list.at(-1)?.text.length <= 500, { message: "Please keep your message under 500 characters" }),
  })
  .strict();
