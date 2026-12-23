// Reads environment variables once, in one place.
// Secrets live in .env (never committed). .env.example lists the names only.

const splitList = (value = "") =>
  value
    .split(",")
    .map((item) => item.trim().replace(/\/$/, ""))
    .filter(Boolean);

const port = Number(process.env.PORT) || 5000;

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port,
  clientUrls: splitList(process.env.CLIENT_URL || "http://localhost:5173"),
  serverUrl: (process.env.BETTER_AUTH_URL || `http://localhost:${port}`).replace(/\/$/, ""),
  mongodbUri: process.env.MONGODB_URI || "",
  mongodbDb: process.env.MONGODB_DB || "greenbasket",
  authSecret: process.env.BETTER_AUTH_SECRET || "",
  googleClientId: process.env.GOOGLE_CLIENT_ID || "",
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || "",
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || "",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  // Change the model here (or in .env) if Google retires it: https://ai.google.dev/gemini-api/docs/models
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.8-flash",
  // Used automatically when the main model is busy (503) or out of quota (429)
  geminiFallbackModel: process.env.GEMINI_FALLBACK_MODEL || "gemini-3.5-flash-lite",
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || "",
  // Stripe refuses very small charges (about 0.50 USD). Card checkouts below this use cash on delivery.
  stripeMinBdt: Number(process.env.STRIPE_MIN_BDT) || 70,
};

// Where Stripe sends the customer back after paying: the first CLIENT_URL
export const clientUrl = env.clientUrls[0];

export const isProduction = env.nodeEnv === "production";
