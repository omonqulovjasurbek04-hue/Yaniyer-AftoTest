import { Response } from "express";
import { z } from "zod";
import * as adminSettingsService from "../services/adminSettings.service";
import { success } from "../utils/apiResponse";
import { AuthRequest, requireUserId } from "../middleware/auth.middleware";

const settingsUpdateSchema = z.object({
  // General
  siteName: z.string().min(1).max(100).optional(),
  siteDescription: z.string().max(500).optional(),
  supportEmail: z.string().email().optional(),
  supportPhone: z.string().optional(),
  
  // Features
  enableRegistration: z.boolean().optional(),
  enableGoogleAuth: z.boolean().optional(),
  enableEmailVerification: z.boolean().optional(),
  requireEmailVerification: z.boolean().optional(),
  
  // Enrollment
  enforceEnrollment: z.boolean().optional(),
  freeTrialDays: z.number().int().min(0).max(365).optional(),
  maxFreeTests: z.number().int().min(0).max(100).optional(),
  
  // Test Settings
  defaultTestDuration: z.number().int().min(300).max(7200).optional(),
  defaultPassScore: z.number().int().min(50).max(100).optional(),
  defaultMaxMistakes: z.number().int().min(0).max(20).optional(),
  enablePracticeMode: z.boolean().optional(),
  enableTicketMode: z.boolean().optional(),
  
  // Payment
  enablePayments: z.boolean().optional(),
  paymentProvider: z.enum(['mock', 'payme', 'click', 'uzum']).optional(),
  currency: z.enum(['UZS', 'USD']).optional(),
  minOrderAmount: z.number().int().min(0).optional(),
  
  // Notifications
  enableEmailNotifications: z.boolean().optional(),
  enableInAppNotifications: z.boolean().optional(),
  
  // Security
  enableTwoFactor: z.boolean().optional(),
  maxLoginAttempts: z.number().int().min(3).max(20).optional(),
  lockoutMinutes: z.number().int().min(1).max(120).optional(),
  sessionTimeoutMinutes: z.number().int().min(15).max(1440).optional(),
  
  // Media
  enableVideoUpload: z.boolean().optional(),
  maxVideoSizeMB: z.number().int().min(10).max(2000).optional(),
  maxImageSizeMB: z.number().int().min(1).max(50).optional(),
  enableDirectDelivery: z.boolean().optional(),
  
  // Leaderboard
  enableLeaderboard: z.boolean().optional(),
  leaderboardCacheSeconds: z.number().int().min(0).max(3600).optional(),
  leaderboardOptInRequired: z.boolean().optional(),
  
  // Maintenance
  maintenanceMode: z.boolean().optional(),
  maintenanceMessage: z.string().max(500).optional(),
  
  // Limits
  maxCoursesPerUser: z.number().int().min(1).max(100).optional(),
  maxTestsPerDay: z.number().int().min(1).max(1000).optional(),
  maxGroupSize: z.number().int().min(5).max(100).optional(),
});

/**
 * GET /api/admin/settings
 * Get all platform settings
 */
export const getSettings = async (_req: AuthRequest, res: Response): Promise<void> => {
  const settings = await adminSettingsService.getSettings();
  success(res, settings);
};

/**
 * PATCH /api/admin/settings
 * Update platform settings
 */
export const updateSettings = async (req: AuthRequest, res: Response): Promise<void> => {
  const actorId = requireUserId(req);
  const updates = settingsUpdateSchema.parse(req.body);
  const settings = await adminSettingsService.updateSettings(actorId, updates);
  success(res, settings);
};

/**
 * POST /api/admin/settings/reset
 * Reset settings to defaults
 */
export const resetSettings = async (req: AuthRequest, res: Response): Promise<void> => {
  const actorId = requireUserId(req);
  const settings = await adminSettingsService.resetSettings(actorId);
  success(res, settings);
};

/**
 * GET /api/admin/dashboard/stats
 * Get dashboard statistics
 */
export const getDashboardStats = async (_req: AuthRequest, res: Response): Promise<void> => {
  const stats = await adminSettingsService.getDashboardStats();
  success(res, stats);
};

/**
 * GET /api/admin/dashboard/activity
 * Get recent activity
 */
export const getRecentActivity = async (req: AuthRequest, res: Response): Promise<void> => {
  const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
  const activity = await adminSettingsService.getRecentActivity(limit);
  success(res, activity);
};
