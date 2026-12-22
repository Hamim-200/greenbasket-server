// Checks your Stripe test setup without the website.
// Run from greenbasket-server:  node --env-file=.env scripts/stripe-check.js
import Stripe from "stripe";

const key = process.env.STRIPE_SECRET_KEY || "";
console.log("STRIPE_SECRET_KEY:", key ? `${key.slice(0, 8)}... (${key.length} characters)` : "MISSING");
console.log("STRIPE_WEBHOOK_SECRET:", process.env.STRIPE_WEBHOOK_SECRET ? "set" : "MISSING");
if (!key.startsWith("sk_test_")) {
  console.log("The secret key must start with sk_test_ (test mode only).");
  process.exit(1);
}

const stripe = new Stripe(key);
try {
  const account = await stripe.accounts.retrieve();
  console.log("Account country:", account.country, "| default currency:", account.default_currency);

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [{ quantity: 1, price_data: { currency: "bdt", unit_amount: 50000, product_data: { name: "GreenBasket test ৳500" } } }],
    success_url: "http://localhost:5173/payment/success?session_id={CHECKOUT_SESSION_ID}",
    cancel_url: "http://localhost:5173/payment/cancel",
  });
  console.log("OK: test checkout created:", session.url);
  await stripe.checkout.sessions.expire(session.id);
} catch (error) {
  console.log("STRIPE ERROR:", error.message);
}
