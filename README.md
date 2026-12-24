# GreenBasket (server)

**The REST API of GreenBasket, a smart grocery marketplace and delivery system.** The website is in a separate repository, `greenbasket-client`.

- **Live site:** [LIVE SITE](https://greenbasket-client-iota.vercel.app/)
- **Client repository:** [CLIENT-REPO](https://github.com/Hamim-200/greenbasket-client)

## Purpose

GreenBasket connects customers with local grocery stores. This API stores the products, carts, orders and payments, checks
who may do what, and calculates every price, stock level and dashboard number on the server.

## Key features

- Email and password login, Google sign-in and JWT access with Better Auth
- Three roles: customer, store manager and admin. Each manager can only reach their own store.
- Product search, filters, sorting and pagination
- One checkout for many stores: each store gets its own order
- Stock is taken and returned in MongoDB transactions, so an item is never sold twice
- Cash on delivery, and card payment with Stripe Checkout. Payments are confirmed with Stripe, never by the browser.
- Dashboard numbers made with MongoDB aggregation pipelines
- Product images on Cloudinary
- AI grocery assistant with Google Gemini, limited to products that are really in the shop
- Customer reviews

## npm packages

| Package | Used for |
| --- | --- |
| `express` | Web server and routes |
| `mongoose`, `mongodb` | Database |
| `better-auth`, `jose` | Login, sessions and JWT checks |
| `zod` | Checking request data |
| `stripe` | Card payments |
| `cloudinary`, `multer` | Image upload |
| `@google/genai` | Gemini AI assistant |
| `express-rate-limit` | Limit on AI messages |
| `helmet`, `cors` | Security headers and allowed websites |

## Run it on your computer

You need Node.js 22.12 or newer and a MongoDB Atlas database.

```bash
npm install
npm run seed
npm run seed:users
npm run dev
```

Copy `.env.example` to `.env` and fill it in before you run the seed commands. The API opens at http://localhost:5000.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the server and restarts it when a file changes |
| `npm start` | Starts the server |
| `npm run seed` | Adds the categories, demo stores and demo products |
| `npm run seed:users` | Adds the admin and the demo accounts |
| `node scripts/check-live.js <api> <site>` | Checks the live site after a deploy |

## Environment variables

Names only. Never commit real values.

| Variable | What it is |
| --- | --- |
| `PORT`, `NODE_ENV` | Local port, and `development` or `production` |
| `CLIENT_URL` | Address of the website. The first one is where Stripe sends customers back. |
| `MONGODB_URI`, `MONGODB_DB` | Database connection and name |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` | Login secret, and the address of this API |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_MIN_BDT` | Stripe test keys, and the smallest card payment |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image upload |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL` | AI assistant |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DEMO_PASSWORD` | Only for `npm run seed:users` |

## Main API routes

All routes start with `/api`.

| Route | Who | What |
| --- | --- | --- |
| `/auth/*` | Everyone | Register, login, Google sign-in, logout |
| `/products`, `/categories`, `/stores` | Everyone | Browse the shop |
| `/reviews` | Everyone reads, customers write | Site reviews |
| `/ai/chat` | Everyone | AI assistant |
| `/users/me` | Logged in | Own profile |
| `/cart`, `/orders`, `/payment` | Customer | Cart, checkout, orders and card payments |
| `/manager/*` | Active store manager | Own products and orders |
| `/admin/*` | Admin | Store managers and transactions |
| `/stats/*` | Each role | Dashboard numbers |

## Deployment

The API runs on Vercel as an Express app (`src/app.js`). Set the variables above in the Vercel project settings.
