import cors from "cors";
import express from "express";
import { toNodeHandler } from "better-auth/node";
import helmet from "helmet";
import { connectDB, dbState } from "./config/db.js";
import { env } from "./config/env.js";
import { auth, connectAuthDB } from "./lib/auth.js";
import { ensureDb } from "./middlewares/ensureDb.js";
import { errorHandler, notFound } from "./middlewares/error.js";
import { stripeWebhook } from "./controllers/payment.controller.js";
import apiRoutes from "./routes/index.js";

const app = express();

app.set("trust proxy", 1); // Vercel sits behind a proxy
app.disable("x-powered-by");

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Allow tools like Thunder Client (no Origin header) and our own client URLs.
      if (!origin || env.clientUrls.includes(origin.replace(/\/$/, ""))) return callback(null, true);
      const error = new Error(`Origin ${origin} is not allowed by CORS`);
      error.statusCode = 403;
      return callback(error);
    },
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["set-auth-token", "set-auth-jwt"],
  }),
);

// Better Auth handles everything under /api/auth (sign up, sign in, Google,
// session, JWT and JWKS). It must come BEFORE express.json() because it reads
// the request body itself.
app.all("/api/auth/*splat", ensureDb, toNodeHandler(auth));

// Stripe webhook: Stripe signs the exact raw bytes, so this route also comes
// BEFORE express.json() and reads the body as a Buffer.
app.post("/api/payment/webhook", express.raw({ type: "application/json" }), ensureDb, stripeWebhook);

app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => {
  res.json({ success: true, message: "GreenBasket API is running", data: { docs: "/api/health" } });
});

// Health check. It really tries MongoDB, because on Vercel a fresh function has
// not connected yet and would always report "disconnected".
app.get("/api/health", async (_req, res) => {
  let healthy = true;
  try {
    await Promise.all([connectDB(), connectAuthDB()]);
  } catch (error) {
    healthy = false;
    console.error("Health check: MongoDB connection failed:", error.message);
  }
  res.status(healthy ? 200 : 503).json({
    success: healthy,
    message: healthy ? "OK" : "Database is not reachable",
    data: {
      status: healthy ? "ok" : "error",
      environment: env.nodeEnv,
      database: dbState(),
      time: new Date().toISOString(),
    },
  });
});

// Everything below needs MongoDB.
app.use("/api", ensureDb, apiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
