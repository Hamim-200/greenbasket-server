import { ApiError } from "../utils/ApiError.js";

// validate({ query, params, body }) runs Zod schemas and stores the cleaned
// values on req.valid. (In Express 5 req.query is read-only, so we never overwrite it.)
export const validate = (schemas) => (req, _res, next) => {
  req.valid = req.valid || {};
  for (const key of ["params", "query", "body"]) {
    if (!schemas[key]) continue;
    const result = schemas[key].safeParse(req[key] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || key,
        message: issue.message,
      }));
      return next(ApiError.badRequest(details[0]?.message || "Invalid input", details));
    }
    req.valid[key] = result.data;
  }
  next();
};
