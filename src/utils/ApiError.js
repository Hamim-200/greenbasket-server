// Throw this anywhere in a route: the error handler turns it into JSON.
// Express 5 forwards errors from async handlers automatically, so no try/catch
// or asyncHandler wrapper is needed.
export class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.details = details;
  }

  static badRequest(message = "Bad request", details) {
    return new ApiError(400, message, details);
  }

  static unauthorized(message = "Please log in to continue") {
    return new ApiError(401, message);
  }

  static forbidden(message = "You do not have permission to do this") {
    return new ApiError(403, message);
  }

  static notFound(message = "Not found") {
    return new ApiError(404, message);
  }

  static conflict(message = "Conflict") {
    return new ApiError(409, message);
  }
}
