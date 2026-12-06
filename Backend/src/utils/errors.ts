export class HttpError extends Error {
  /** Optional machine-readable list (e.g. conflicting slots, invalid import rows) returned as `errors`. */
  details?: unknown[];
  /** Translation key for i18n support */
  translationKey?: string;
  
  constructor(public status: number, message: string, translationKey?: string) {
    super(message);
    this.name = "HttpError";
    this.translationKey = translationKey;
  }
}

export const badRequest = (message: string, key?: string) => new HttpError(400, message, key || 'error.bad_request');
export const unauthorized = (message = "Authentication required", key?: string) => new HttpError(401, message, key || 'error.unauthorized');
export const forbidden = (message = "Forbidden", key?: string) => new HttpError(403, message, key || 'error.forbidden');
export const notFound = (message: string, key?: string) => new HttpError(404, message, key || 'error.not_found');
export const conflict = (message: string, key?: string) => new HttpError(409, message, key || 'error.validation_failed');
