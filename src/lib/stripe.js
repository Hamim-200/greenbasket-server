import Stripe from "stripe";
import { env } from "../config/env.js";

// One Stripe client for the whole server. The secret key stays on the server only.
export const stripe = env.stripeSecretKey ? new Stripe(env.stripeSecretKey) : null;

export const isStripeReady = () => Boolean(stripe);

// BDT is a two-decimal currency for Stripe: ৳380 is sent as 38000 (paisa)
export const toStripeAmount = (taka) => Math.round(taka * 100);
