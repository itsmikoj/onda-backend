import type { AppContext } from "./env";

export type AppStatusCode = 400 | 401 | 404 | 409 | 411 | 413 | 416 | 500 | 502;

export class AppError extends Error {
  constructor(
    readonly status: AppStatusCode,
    readonly code: string,
    message: string,
    readonly details?: unknown,
    readonly headers?: Record<string, string>,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class BadRequestError extends AppError {
  constructor(message = "Invalid request", details?: unknown) {
    super(400, "bad_request", message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required") {
    super(401, "unauthorized", message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super(404, "not_found", message);
  }
}

export class ConflictError extends AppError {
  constructor(message = "Resource conflict") {
    super(409, "conflict", message);
  }
}

export class LengthRequiredError extends AppError {
  constructor(message = "Content-Length header is required") {
    super(411, "length_required", message);
  }
}

export class PayloadTooLargeError extends AppError {
  constructor(message = "File exceeds the maximum allowed size") {
    super(413, "payload_too_large", message);
  }
}

export class RangeNotSatisfiableError extends AppError {
  constructor(totalSize: number) {
    super(416, "range_not_satisfiable", "Requested range is not satisfiable", undefined, {
      "Content-Range": `bytes */${totalSize}`,
    });
  }
}

export class ExternalError extends AppError {
  constructor(message = "External service unavailable") {
    super(502, "external_error", message);
  }
}

export function errorHandler(error: Error, c: AppContext): Response {
  if (error instanceof AppError) {
    return c.json(
      {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details === undefined ? {} : { details: error.details }),
        },
      },
      error.status,
      error.headers,
    );
  }

  console.error("Unhandled error:", error);
  return c.json({ error: { code: "internal_error", message: "Internal server error" } }, 500);
}
