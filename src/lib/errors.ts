import { logger } from "@/lib/logger";

export type ErrorCode =
  "VALIDATION" | "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "RATE_LIMITED" | "UPSTREAM" | "INTERNAL";

const STATUS: Record<ErrorCode, number> = {
  VALIDATION: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  UPSTREAM: 502,
  INTERNAL: 500,
};

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = STATUS[code];
    this.details = details;
  }
}

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  return new AppError("INTERNAL", "Something went wrong");
}

export type Failure = {
  code: ErrorCode;
  message: string;
  status: number;
  requestId: string;
  details?: unknown;
};

export type Result<T> = { ok: true; data: T } | { ok: false; error: Failure };

export async function withErrorHandling<T>(
  operation: string,
  fn: () => Promise<T>,
  requestId: string = crypto.randomUUID(),
): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    const appError = toAppError(error);
    const log = appError.status >= 500 ? logger.error : logger.warn;
    log.call(logger, {
      requestId,
      operation,
      code: appError.code,
      err: error instanceof Error ? { name: error.name, message: error.message } : String(error),
    });
    return {
      ok: false,
      error: {
        code: appError.code,
        message: appError.message,
        status: appError.status,
        requestId,
        details: appError.details,
      },
    };
  }
}
