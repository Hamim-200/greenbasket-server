import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';

const app = express();

// Security headers (hides "X-Powered-By: Express", adds safe defaults)
app.use(helmet());

// Only our own frontend(s) may call this API from a browser
app.use(
  cors({
    origin(origin, callback) {
      // Requests without an Origin header (Thunder Client, Postman, Stripe webhooks) are allowed
      if (!origin || env.clientUrls.includes(origin)) {
        return callback(null, true);
      }
      const error = new Error(`Origin ${origin} is not allowed by CORS`);
      error.status = 403;
      return callback(error);
    },
    allowedHeaders: ['Content-Type', 'Authorization'],
    // Better Auth sends tokens back in these headers; the browser may read them
    exposedHeaders: ['set-auth-token', 'set-auth-jwt'],
  })
);

// Read JSON request bodies (max 1 MB)
app.use(express.json({ limit: '1mb' }));

// Routes
app.get('/', (req, res) => {
  res.json({ success: true, message: 'GreenBasket API is running' });
});

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'OK',
    data: {
      status: 'ok',
      environment: env.nodeEnv,
      time: new Date().toISOString(),
    },
  });
});

// 404 for any route we did not define
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Central error handler (must have 4 arguments)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({
    success: false,
    message: status === 500 ? 'Something went wrong on the server' : err.message,
  });
});

export default app;