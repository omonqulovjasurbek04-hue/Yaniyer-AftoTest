/**
 * Localized error helpers
 * Use these instead of plain error functions to support multiple languages
 */

import { HttpError, badRequest, unauthorized, forbidden, notFound, conflict } from "../utils/errors";

// Authentication errors
export const authErrors = {
  invalidCredentials: () => unauthorized("Invalid credentials", 'auth.invalid_credentials'),
  accountDisabled: () => forbidden("Account is disabled", 'auth.account_disabled'),
  accountLocked: () => new HttpError(429, "Account locked", 'auth.account_locked'),
  emailExists: () => conflict("Email already exists", 'auth.email_already_exists'),
  phoneExists: () => conflict("Phone already exists", 'auth.phone_already_exists'),
  invalidToken: () => unauthorized("Invalid token", 'auth.invalid_token'),
  emailNotVerified: () => forbidden("Email not verified", 'auth.email_not_verified'),
  passwordWeak: () => badRequest("Password too weak", 'auth.password_too_weak'),
  twoFactorRequired: () => unauthorized("2FA required", 'auth.2fa_required'),
  twoFactorInvalid: () => unauthorized("Invalid 2FA code", 'auth.2fa_invalid'),
};

// Test errors
export const testErrors = {
  noQuestions: () => badRequest("No questions available", 'test.no_questions'),
  alreadyFinished: () => badRequest("Test already finished", 'test.already_finished'),
  timeExpired: () => badRequest("Time expired", 'test.time_expired'),
  questionNotFound: () => notFound("Question not found", 'test.question_not_found'),
  invalidAnswer: () => badRequest("Invalid answer", 'test.invalid_answer'),
  attemptLimit: () => conflict("Attempt limit reached", 'test.attempt_limit'),
};

// Course errors
export const courseErrors = {
  notFound: () => notFound("Course not found", 'course.not_found'),
  noAccess: () => forbidden("No access to course", 'course.no_access'),
  enrollmentRequired: () => forbidden("Enrollment required", 'course.enrollment_required'),
};

// Payment errors
export const paymentErrors = {
  failed: () => badRequest("Payment failed", 'payment.failed'),
  cancelled: () => badRequest("Payment cancelled", 'payment.cancelled'),
};

// Generic errors with translation keys
export const i18nBadRequest = (message: string, key: string) => badRequest(message, key);
export const i18nUnauthorized = (message: string, key: string) => unauthorized(message, key);
export const i18nForbidden = (message: string, key: string) => forbidden(message, key);
export const i18nNotFound = (message: string, key: string) => notFound(message, key);
export const i18nConflict = (message: string, key: string) => conflict(message, key);
