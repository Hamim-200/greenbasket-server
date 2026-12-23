import { askAssistant } from "../services/ai.service.js";
import { sendSuccess } from "../utils/response.js";

// POST /api/ai/chat { messages: [{ role, text }] } -> { reply, products }
export async function chat(req, res) {
  const data = await askAssistant(req.valid.body.messages);
  sendSuccess(res, { data, message: "Assistant replied" });
}
