import mongoose from "mongoose";
import { isProduction } from "../config/env.js";

export function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    data: null,
  });
}

// Central error handler. Turns known errors into friendly JSON and hides
// stack traces in production.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  let status = err.statusCode || err.status || 500;
  let message = err.message || "Something went wrong";
  let details = err.details;

  if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    message = details[0]?.message || "Validation failed";
  } else if (err?.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {})[0] || "field";
    message = `That ${field} is already in use`;
  } else if (err?.name === "MulterError") {
    status = 400;
    message = err.code === "LIMIT_FILE_SIZE" ? "Image must be 2 MB or smaller" : `Upload problem: ${err.message}`;
  } else if (err?.type === "entity.parse.failed") {
    status = 400;
    message = "Request body is not valid JSON";
  } else if (err?.name === "MongooseServerSelectionError" || err?.name === "MongoServerSelectionError") {
    status = 503;
    message = "Database is not reachable right now. Please try again.";
  }

  if (status >= 500) {
    console.error(`[error] ${req.method} ${req.originalUrl}`, err);
    if (isProduction) message = status === 503 ? message : "Something went wrong on our side";
  }

  const body = { success: false, message, data: null };
  if (details) body.details = details;
  if (!isProduction && status >= 500) body.stack = err.stack;
  res.status(status).json(body);
}
