import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env.js";

// The Gemini key is used only here, on the server. The browser never sees it.
export const gemini = env.geminiApiKey ? new GoogleGenAI({ apiKey: env.geminiApiKey, httpOptions: { timeout: 25_000 } }) : null;

export const isGeminiReady = () => Boolean(gemini);
