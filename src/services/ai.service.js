import { ThinkingLevel, Type } from "@google/genai";
import { env } from "../config/env.js";
import { LOW_STOCK_LIMIT } from "../constants/index.js";
import { gemini } from "../lib/gemini.js";
import { Category, Product } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";
import { activeStoreIds } from "./catalog.service.js";

const MAX_CATALOGUE = 40;

const SYSTEM_INSTRUCTION = `You are "Basket Buddy", the grocery shopping assistant of GreenBasket, an online grocery marketplace in Bangladesh.

What you help with: groceries, cooking ingredients, meal ideas, weekly shopping lists, product units and quantities, storing and choosing fresh food, and how to shop on GreenBasket.
Politely decline anything unrelated (coding, homework, politics, medical or legal advice) in one sentence and steer back to groceries.

Rules for products:
- Recommend products ONLY from the CATALOGUE in the user's message. Never invent products, prices, stores, discounts or stock.
- Each catalogue line is: id | name | unit | price | stock | store | category. Prices are in Bangladeshi Taka (৳).
- If something the customer wants is not in the catalogue or is out of stock, say so clearly and suggest in-stock alternatives from the catalogue (same category first).
- Put the ids of every catalogue product you recommend in "productIds" (at most 8), in the order you mention them. Use an empty list when you recommend none.

Style:
- Friendly, simple English. Short: usually under 120 words. Use short lines or "-" bullet lists; no markdown headings, tables or bold.
- Weekly lists and meal plans: group by category and give sensible quantities for the household size (ask for the size if it matters and is not given; assume 4 people otherwise).
- Units: explain simply (1 kg = 1000 g, 500 g = half a kilo, 1 litre = 1000 ml, 1 dozen = 12 pieces) with a practical example.
- Mention a price only if it is in the catalogue.
- Never ask for or repeat personal details such as phone numbers, addresses or card numbers.`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    reply: { type: Type.STRING, description: "The answer shown to the customer" },
    productIds: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Catalogue ids of recommended products" },
  },
  required: ["reply", "productIds"],
};

// Words customers use -> our category slugs
const CATEGORY_WORDS = {
  fruits: ["fruit", "apple", "banana", "mango", "orange", "grape", "guava", "papaya", "lemon", "dessert", "juice"],
  vegetables: ["vegetable", "veg", "potato", "onion", "tomato", "garlic", "ginger", "spinach", "carrot", "cucumber", "salad", "chili", "chilli", "curry", "bhaji"],
  "dairy-eggs": ["milk", "egg", "cheese", "butter", "yogurt", "yoghurt", "doi", "dairy", "ghee", "breakfast"],
  "meat-fish": ["meat", "chicken", "beef", "mutton", "fish", "hilsa", "ilish", "rui", "prawn", "shrimp", "protein", "biryani", "kebab"],
  bakery: ["bread", "bun", "cake", "biscuit", "toast", "bakery", "breakfast", "sandwich"],
  beverages: ["drink", "tea", "coffee", "juice", "water", "soda", "beverage"],
  snacks: ["snack", "chips", "chocolate", "nuts", "peanut", "cashew", "noodle", "tiffin", "kids"],
  "pantry-staples": ["rice", "dal", "lentil", "oil", "flour", "atta", "sugar", "salt", "spice", "masala", "honey", "pantry", "biryani", "weekly", "month", "staple", "cook"],
};

function categorySlugsFor(text) {
  const lower = text.toLowerCase();
  const weekly = /week|month|list|plan|family|household/.test(lower);
  if (weekly) return Object.keys(CATEGORY_WORDS); // a full list needs every category
  return Object.entries(CATEGORY_WORDS)
    .filter(([, words]) => words.some((w) => lower.includes(w)))
    .map(([slug]) => slug);
}

// Picks up to 40 relevant, public products: text search, then matching categories, then popular items
async function findCatalogue(messages) {
  const userText = messages.filter((m) => m.role === "user").slice(-3).map((m) => m.text).join(" ");
  const storeIds = await activeStoreIds();
  const base = { isActive: true, store: { $in: storeIds } };
  const picked = new Map();
  const add = (list) => list.forEach((p) => picked.size < MAX_CATALOGUE && picked.set(String(p._id), p));
  const select = "name unit price finalPrice stock store category isFeatured";
  const populate = [
    { path: "store", select: "name" },
    { path: "category", select: "name slug" },
  ];

  const words = userText.replace(/[^\p{L}\p{N}\s]/gu, " ").trim();
  if (words) {
    add(await Product.find({ ...base, $text: { $search: words } }).select(select).populate(populate).limit(20).lean());
  }

  const slugs = categorySlugsFor(userText);
  if (slugs.length && picked.size < MAX_CATALOGUE) {
    const categories = await Category.find({ slug: { $in: slugs } }).distinct("_id");
    add(await Product.find({ ...base, category: { $in: categories }, _id: { $nin: [...picked.keys()] } }).select(select).populate(populate).sort({ stock: -1 }).limit(MAX_CATALOGUE).lean());
  }

  if (picked.size < 15) {
    add(await Product.find({ ...base, _id: { $nin: [...picked.keys()] } }).select(select).populate(populate).sort({ isFeatured: -1, discountPercent: -1 }).limit(15).lean());
  }
  return [...picked.values()];
}

const stockText = (stock) => (stock <= 0 ? "out of stock" : stock <= LOW_STOCK_LIMIT ? `only ${stock} left` : "in stock");

function catalogueText(products) {
  return products
    .map((p) => {
      const price = p.finalPrice < p.price ? `৳${p.finalPrice} (was ৳${p.price})` : `৳${p.price}`;
      return [String(p._id), p.name, `per ${p.unit}`, price, stockText(p.stock), p.store?.name, p.category?.name].join(" | ");
    })
    .join("\n");
}

function parseModelJson(text) {
  try {
    const data = JSON.parse(text);
    return { reply: String(data.reply ?? "").trim(), productIds: Array.isArray(data.productIds) ? data.productIds.map(String) : [] };
  } catch {
    return { reply: String(text ?? "").trim(), productIds: [] }; // fall back to plain text, no cards
  }
}

const BUSY = new Set([429, 500, 503, 504]);

// Tries the main model, then the fallback model if Google says it is busy
async function generateWithFallback(request) {
  const models = [...new Set([env.geminiModel, env.geminiFallbackModel].filter(Boolean))];
  let lastError;
  for (const model of models) {
    try {
      return await gemini.models.generateContent({ model, ...request });
    } catch (error) {
      lastError = error;
      console.error(`Gemini error (${model}):`, error.status ?? "", error.message);
      if (!BUSY.has(error.status)) break; // a wrong key or bad request won't work on another model either
    }
  }
  const status = lastError?.status;
  if (BUSY.has(status)) throw new ApiError(503, "The assistant is busy right now. Please try again in a minute.");
  if (status === 400 || status === 401 || status === 403) throw new ApiError(503, "The AI assistant is not available right now. Please try again later.");
  if (status === 404) throw new ApiError(503, "The AI model is not available. The site owner needs to update GEMINI_MODEL.");
  throw new ApiError(502, "The assistant could not answer right now. Please try again.");
}

// messages: [{ role: "user" | "model", text }], oldest first, last one from the user
export async function askAssistant(messages) {
  if (!gemini) throw new ApiError(503, "The AI assistant is not set up yet. Please try again later.");

  const catalogue = await findCatalogue(messages);
  const history = messages.slice(0, -1).map((m) => ({ role: m.role, parts: [{ text: m.text }] }));
  const last = messages.at(-1).text;
  const prompt = `CATALOGUE (only these products exist right now):\n${catalogueText(catalogue) || "(empty)"}\n\nCUSTOMER: ${last}`;

  const request = {
    contents: [...history, { role: "user", parts: [{ text: prompt }] }],
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
      temperature: 0.4,
      // Gemini 3 models "think" first and those tokens count toward the limit,
      // so keep thinking low and leave plenty of room for the answer
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      maxOutputTokens: 4096,
    },
  };
  const response = await generateWithFallback(request);

  const { reply, productIds } = parseModelJson(response.text);
  if (!reply) {
    const candidate = response.candidates?.[0];
    console.error("Gemini gave no answer. finishReason:", candidate?.finishReason, "| blockReason:", response.promptFeedback?.blockReason ?? "none");
    throw new ApiError(502, "The assistant could not answer right now. Please try again.");
  }

  // Only real catalogue products, with live prices and stock from the database
  const allowed = new Map(catalogue.map((p) => [String(p._id), p]));
  const ids = [...new Set(productIds)].filter((id) => allowed.has(id)).slice(0, 8);
  const products = await Product.find({ _id: { $in: ids } })
    .select("name image unit price finalPrice discountPercent stock store category")
    .populate("store", "name slug")
    .populate("category", "name slug")
    .lean();
  const ordered = ids.map((id) => products.find((p) => String(p._id) === id)).filter(Boolean);

  return { reply, products: ordered };
}
