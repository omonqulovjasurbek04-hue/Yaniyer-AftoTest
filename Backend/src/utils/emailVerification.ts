import { User } from "@prisma/client";
import { forbidden } from "./errors";

/**
 * Email verification enforcement utilities.
 * Use these to require verified email for sensitive operations.
 */

/**
 * Throws an error if the user's email is not verified.
 * Use before sensitive operations like withdrawals, role changes, etc.
 */
export const requireVerifiedEmail = (user: User): void => {
  // Accounts without an e-mail address don't need verification.
  if (!user.email) return;

  if (!user.emailVerifiedAt) {
    throw forbidden("Please verify your email address to perform this action");
  }
};

/**
 * Check if email verification is needed for an operation.
 * Returns true if verification is required but missing.
 */
export const isEmailVerificationRequired = (user: User): boolean => {
  return Boolean(user.email && !user.emailVerifiedAt);
};

/**
 * Operations that require verified email.
 * Extend this list as needed.
 */
export const VERIFIED_EMAIL_REQUIRED_FOR = [
  "withdraw_funds",
  "become_teacher",
  "create_course",
  "request_refund",
  "change_payment_method",
  "delete_account",
] as const;

export type VerifiedOperation = typeof VERIFIED_EMAIL_REQUIRED_FOR[number];

/**
 * Middleware-style check for specific operations.
 */
export const requireVerifiedEmailFor = (_operation: VerifiedOperation) => {
  return (user: User): void => {
    requireVerifiedEmail(user);
  };
};
