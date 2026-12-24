import { connectDB } from "../config/db.js";
import { connectAuthDB } from "../lib/auth.js";

// Makes sure MongoDB is connected before a route runs.
// Locally this resolves instantly after the first connection; on Vercel it
// reuses the cached connection of a warm function. Both connections are checked:
// Mongoose (products, orders) and Better Auth (login, sessions).
export async function ensureDb(_req, _res, next) {
  await Promise.all([connectDB(), connectAuthDB()]);
  next();
}
