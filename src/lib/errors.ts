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

type LoggedError = { name: string; message: string; cause?: { code?: string; message: string } };

function withoutParams(message: string): string {
  const cut = message.indexOf("\nparams:");
  return cut === -1 ? message : message.slice(0, cut);
}

function describeError(error: unknown): LoggedError | string {
  if (!(error instanceof Error)) return String(error);
  const logged: LoggedError = { name: error.name, message: withoutParams(error.message) };
  const cause = error.cause;
  if (cause instanceof Error) {
    const code = (cause as { code?: unknown }).code;
    logged.cause = { ...(typeof code === "string" ? { code } : {}), message: withoutParams(cause.message) };
  }
  return logged;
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
      err: describeError(error),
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
