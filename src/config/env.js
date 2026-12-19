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
};

export const isProduction = env.nodeEnv === "production";
