import { Response, NextFunction, RequestHandler } from "express";
import { AuthRequest } from "./auth.middleware";
import { prisma } from "../config/database";
import { env } from "../config/env";
import { error } from "../utils/apiResponse";
import { hasPermission } from "../lib/permissions";

/**
 * With ADMIN_2FA_REQUIRED=true, roles that can open the admin panel must have two-factor sign-in enabled.
 * Only /api/admin is gated: /api/auth/2fa/* stays open, so an admin without 2FA can turn it on instead of being locked out.
 * Runs after authMiddleware.
 */
export const requireAdminTwoFactor: RequestHandler = async (req, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = (req as AuthRequest).user;
    if (!env.ADMIN_2FA_REQUIRED || !user || !hasPermission(user.role, "admin:access")) {
      next();
      return;
    }
    const row = await prisma.user.findUnique({ where: { id: user.userId }, select: { totpEnabledAt: true } });
    if (!row?.totpEnabledAt) {
      error(res, "Two-factor authentication must be enabled to use the admin panel", 403);
      return;
    }
    next();
  } catch (err) {
    next(err);
  }
};
