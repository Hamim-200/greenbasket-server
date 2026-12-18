import mongoose from "mongoose";
import { env } from "./env.js";

// On Vercel every request may start a fresh function, but warm functions reuse
// the module scope. Caching the connection promise on globalThis means we
// connect once per warm instance instead of once per request.
const cached = globalThis.__greenbasketMongo ?? { conn: null, promise: null };
globalThis.__greenbasketMongo = cached;

mongoose.set("strictQuery", true);

export async function connectDB() {
  if (cached.conn) return cached.conn;

  if (!env.mongodbUri) {
    throw new Error("MONGODB_URI is missing. Add it to your .env file.");
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(env.mongodbUri, {
        dbName: process.env.MONGODB_DB || "greenbasket",
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10,
      })
      .then((m) => m)
      .catch((error) => {
        cached.promise = null; // allow a retry on the next request
        throw error;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

export function dbState() {
  const states = ["disconnected", "connected", "connecting", "disconnecting"];
  return states[mongoose.connection.readyState] ?? "unknown";
}

export async function disconnectDB() {
  await mongoose.disconnect();
  cached.conn = null;
  cached.promise = null;
}
