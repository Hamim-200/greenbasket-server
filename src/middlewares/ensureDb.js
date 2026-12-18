import { connectDB } from "../config/db.js";

// Makes sure MongoDB is connected before a route runs.
// Locally this resolves instantly after the first connection; on Vercel it
// reuses the cached connection of a warm function.
export async function ensureDb(_req, _res, next) {
  await connectDB();
  next();
}
