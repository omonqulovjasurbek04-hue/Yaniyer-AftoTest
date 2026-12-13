import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { error } from "../utils/apiResponse";
import { HttpError } from "../utils/errors";
import { env } from "../config/env";
import { captureError, routeLabel } from "../lib/monitoring";
import { t, getUserLanguage } from "../lib/i18n";

export const errorMiddleware = (
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const lang = getUserLanguage(req.headers['accept-language']);
  
  if (err instanceof ZodError) {
    const errors = err.issues.map((e) => ({
      path: e.path.map(String).join("."),
      message: e.message,
    }));
    error(res, t('error.validation_failed', lang), 422, errors);
    return;
  }

  if (err instanceof HttpError) {
    const message = err.translationKey ? t(err.translationKey as Parameters<typeof t>[0], lang) : err.message;
    error(res, message, err.status, err.details ?? []);
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      error(res, t('error.validation_failed', lang), 409);
      return;
    }
    if (err.code === "P2025") {
      error(res, t('error.not_found', lang), 404);
      return;
    }
    if (err.code === "P2003") {
      error(res, t('error.bad_request', lang), 400);
      return;
    }
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    error(res, t('error.validation_failed', lang), 400);
    return;
  }

  // body-parser failures (too large, wrong charset, aborted upload...) are client errors, not server errors.
  const parserErr = err as { type?: string; status?: number };
  if (typeof parserErr?.type === "string" && parserErr.type.startsWith("entity.") && parserErr.status && parserErr.status < 500) {
    const message =
      parserErr.status === 413 ? "Request body is too large" : parserErr.type === "entity.parse.failed" ? "Malformed JSON body" : "Invalid request body";
    error(res, message, parserErr.status);
    return;
  }

  captureError(err, { userId: (req as Request & { user?: { userId: string } }).user?.userId, method: req.method, route: routeLabel(req) });
  if (env.NODE_ENV !== "production") {
    console.error(err);
  } else {
    console.error("Unhandled error:", err instanceof Error ? err.message : "unknown");
  }
  error(res, t('error.internal_server', lang), 500);
};

export default errorMiddleware;
