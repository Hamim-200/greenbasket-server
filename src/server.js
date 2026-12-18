import app from './app.js';
import { env } from './config/env.js';

// On Vercel, the platform runs the exported app itself (it sets process.env.VERCEL).
// On your computer, we start a normal HTTP server.
if (!process.env.VERCEL) {
  app.listen(env.port, () => {
    console.log(`GreenBasket API running at http://localhost:${env.port}`);
  });
}

export default app;