// Reads environment variables once, in one place.
// Secrets live in .env (never committed). .env.example lists the names only.

const splitList = (value = "") =>
  value
    .split(",")
    .map((item) => item.trim().replace(/\/$/, ""))
    .filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  clientUrls: splitList(process.env.CLIENT_URL || "http://localhost:5173"),
  mongodbUri: process.env.MONGODB_URI || "",
};

export const isProduction = env.nodeEnv === "production";
