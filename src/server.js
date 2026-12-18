import app from "./app.js";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";

// Locally we connect first, then listen. On Vercel the platform imports `app`
// and the ensureDb middleware connects on the first request instead.
if (!process.env.VERCEL) {
  try {
    const conn = await connectDB();
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    console.error("Check MONGODB_URI in .env and Network Access in MongoDB Atlas.");
    process.exit(1);
  }

  app.listen(env.port, () => {
    console.log(`GreenBasket API running on http://localhost:${env.port}`);
  });
}

export default app;
