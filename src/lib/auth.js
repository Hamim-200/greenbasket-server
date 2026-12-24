import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { bearer, jwt } from "better-auth/plugins";
import { MongoClient, ObjectId } from "mongodb";
import { env } from "../config/env.js";
import { ROLES, USER_STATUS } from "../constants/index.js";
import { Store } from "../models/index.js";
import { slugify } from "../utils/slugify.js";
import { PASSWORD_MESSAGE, PASSWORD_RULE } from "./password.js";

if (!env.authSecret) {
  console.warn("[auth] BETTER_AUTH_SECRET is missing. Add it to .env before logging in.");
}

// Better Auth talks to MongoDB through the official driver. The client is
// cached on globalThis so a warm Vercel function reuses one connection pool.
const mongoClient =
  globalThis.__greenbasketAuthMongo ??
  new MongoClient(env.mongodbUri || "mongodb://127.0.0.1:27017", {
    serverSelectionTimeoutMS: 10_000,
    maxPoolSize: 5,
    maxIdleTimeMS: 60_000,
  });
globalThis.__greenbasketAuthMongo = mongoClient;
const db = mongoClient.db(env.mongodbDb);

// If the first connection fails, the driver keeps the closed connection and every
// later query fails with "Topology is closed". Calling connect() opens a new one.
// When it is already connected, connect() returns right away.
export async function connectAuthDB() {
  await mongoClient.connect();
}

const SIGN_UP_ROLES = [ROLES.CUSTOMER, ROLES.MANAGER]; // "admin" can never self-register

const google =
  env.googleClientId && env.googleClientSecret
    ? { google: { clientId: env.googleClientId, clientSecret: env.googleClientSecret } }
    : {};

export const auth = betterAuth({
  appName: "GreenBasket",
  baseURL: env.serverUrl,
  basePath: "/api/auth",
  secret: env.authSecret,
  database: mongodbAdapter(db, { client: mongoClient }),
  trustedOrigins: env.clientUrls,

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    maxPasswordLength: 64,
    autoSignIn: true,
  },

  socialProviders: google,

  user: {
    additionalFields: {
      role: { type: "string", required: false, defaultValue: ROLES.CUSTOMER, input: true },
      status: { type: "string", required: false, defaultValue: USER_STATUS.ACTIVE, input: false },
      phone: { type: "string", required: false, defaultValue: "", input: true },
      // Only used while a manager signs up; removed right after the store is created.
      storeName: { type: "string", required: false, input: true },
      storeAddress: { type: "string", required: false, input: true },
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh the expiry once a day
  },

  // Validate the sign-up form on the server too. Never trust the client.
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-up/email") return;
      const body = ctx.body || {};
      const role = body.role || ROLES.CUSTOMER;

      if (!SIGN_UP_ROLES.includes(role)) {
        throw new APIError("BAD_REQUEST", { message: "You can only register as a customer or a store manager" });
      }
      if (!PASSWORD_RULE.test(body.password || "")) {
        throw new APIError("BAD_REQUEST", { message: PASSWORD_MESSAGE });
      }
      if (body.image && !/^https?:\/\/\S+$/i.test(body.image)) {
        throw new APIError("BAD_REQUEST", { message: "Photo URL must start with http:// or https://" });
      }

      if (role === ROLES.MANAGER) {
        const storeName = String(body.storeName || "").trim();
        const storeAddress = String(body.storeAddress || "").trim();
        if (storeName.length < 3 || storeAddress.length < 5) {
          throw new APIError("BAD_REQUEST", { message: "Store name and store address are required for store managers" });
        }
        const taken = await db.collection("stores").findOne({ slug: slugify(storeName) });
        if (taken) throw new APIError("BAD_REQUEST", { message: "A store with this name already exists" });
      }
    }),
  },

  databaseHooks: {
    user: {
      create: {
        before: async (user, ctx) => {
          const fromEmailSignUp = ctx?.path === "/sign-up/email";
          // Google (and any other non-form sign-up) always creates a customer.
          const role = fromEmailSignUp && user.role === ROLES.MANAGER ? ROLES.MANAGER : ROLES.CUSTOMER;
          return {
            data: {
              ...user,
              role,
              status: role === ROLES.MANAGER ? USER_STATUS.PENDING : USER_STATUS.ACTIVE,
              phone: user.phone || "",
            },
          };
        },
        after: async (user) => {
          if (user.role !== ROLES.MANAGER) return;
          // One manager = one store. The store stays hidden until the admin approves.
          await Store.create({
            name: String(user.storeName).trim(),
            address: String(user.storeAddress).trim(),
            manager: new ObjectId(user.id),
            isActive: false,
          });
          await db.collection("user").updateOne(
            { _id: new ObjectId(user.id) },
            { $unset: { storeName: "", storeAddress: "" } },
          );
        },
      },
    },
    session: {
      create: {
        // Deactivated accounts cannot log in. Pending managers can, so they
        // can see the "waiting for approval" screen.
        before: async (session) => {
          const user = await db.collection("user").findOne({ _id: new ObjectId(session.userId) });
          if (user?.status === USER_STATUS.INACTIVE) {
            throw new APIError("FORBIDDEN", { message: "Your account has been deactivated. Please contact support." });
          }
        },
      },
    },
  },

  plugins: [
    bearer(),
    jwt({
      jwt: {
        issuer: env.serverUrl,
        audience: env.serverUrl,
        expirationTime: "15m",
        definePayload: ({ user }) => ({
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          status: user.status,
        }),
      },
    }),
  ],
});
