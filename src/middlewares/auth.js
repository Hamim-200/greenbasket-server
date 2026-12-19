import { createLocalJWKSet, errors as joseErrors, jwtVerify } from "jose";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { USER_STATUS } from "../constants/index.js";
import { auth } from "../lib/auth.js";
import { User } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";

// Public keys come straight from Better Auth (no HTTP call). They are cached
// and reloaded when a token is signed with a key we have not seen yet.
let keySet = null;
async function loadKeySet() {
  const jwks = await auth.api.getJwks();
  keySet = createLocalJWKSet(jwks);
  return keySet;
}

async function verify(token) {
  const options = { issuer: env.serverUrl, audience: env.serverUrl };
  try {
    return await jwtVerify(token, keySet ?? (await loadKeySet()), options);
  } catch (error) {
    if (error instanceof joseErrors.JWKSNoMatchingKey) {
      return jwtVerify(token, await loadKeySet(), options);
    }
    throw error;
  }
}

// requireAuth: the request must carry "Authorization: Bearer <JWT>".
// The JWT proves who the user is; the database tells us their current
// role and status (so a deactivated user is blocked right away).
export async function requireAuth(req, _res, next) {
  const header = req.get("authorization") || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) throw ApiError.unauthorized();

  let payload;
  try {
    ({ payload } = await verify(token));
  } catch {
    throw ApiError.unauthorized("Your session has expired. Please log in again.");
  }

  if (!mongoose.isValidObjectId(payload.sub)) throw ApiError.unauthorized();
  const user = await User.findById(payload.sub).select("name email image role status phone createdAt").lean();
  if (!user) throw ApiError.unauthorized("Account not found");
  if (user.status === USER_STATUS.INACTIVE) {
    throw ApiError.forbidden("Your account has been deactivated. Please contact support.");
  }

  req.user = { ...user, id: String(user._id) };
  next();
}

// requireRole("admin") or requireRole("manager", "admin")
export const requireRole =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user) throw ApiError.unauthorized();
    if (!roles.includes(req.user.role)) throw ApiError.forbidden();
    next();
  };

// Managers must be approved before they can manage products or orders.
export function requireActive(req, _res, next) {
  if (req.user?.status !== USER_STATUS.ACTIVE) {
    throw ApiError.forbidden("Your account is waiting for admin approval");
  }
  next();
}
