/**
 * Admin Dashboard Settings Service
 * Manages platform-wide settings, features, and configurations
 */

import { prisma } from "../config/database";
import { badRequest } from "../utils/errors";
import { writeAudit } from "./audit.service";
import { cache } from "../lib/cache";

export interface PlatformSettings {
  // General
  siteName: string;
  siteDescription: string;
  supportEmail: string;
  supportPhone: string;
  
  // Features
  enableRegistration: boolean;
  enableGoogleAuth: boolean;
  enableEmailVerification: boolean;
  requireEmailVerification: boolean;
  
  // Enrollment & Access
  enforceEnrollment: boolean;
  freeTrialDays: number;
  maxFreeTests: number;
  
  // Test Settings
  defaultTestDuration: number; // seconds
  defaultPassScore: number; // percent
  defaultMaxMistakes: number;
  enablePracticeMode: boolean;
  enableTicketMode: boolean;
  
  // Payment
  enablePayments: boolean;
  paymentProvider: string;
  currency: string;
  minOrderAmount: number;
  
  // Notifications
  enableEmailNotifications: boolean;
  enableInAppNotifications: boolean;
  
  // Security
  enableTwoFactor: boolean;
  maxLoginAttempts: number;
  lockoutMinutes: number;
  sessionTimeoutMinutes: number;
  
  // Media
  enableVideoUpload: boolean;
  maxVideoSizeMB: number;
  maxImageSizeMB: number;
  enableDirectDelivery: boolean;
  
  // Leaderboard
  enableLeaderboard: boolean;
  leaderboardCacheSeconds: number;
  leaderboardOptInRequired: boolean;
  
  // Maintenance
  maintenanceMode: boolean;
  maintenanceMessage: string;
  
  // Limits
  maxCoursesPerUser: number;
  maxTestsPerDay: number;
  maxGroupSize: number;
}

const SETTINGS_CACHE_KEY = 'platform:settings';
const SETTINGS_CACHE_TTL = 300; // 5 minutes

/**
 * Get all platform settings (cached)
 */
export const getSettings = async (): Promise<PlatformSettings> => {
  const cached = await cache.get<PlatformSettings>(SETTINGS_CACHE_KEY);
  if (cached) return cached;
  
  // Default settings
  const defaults: PlatformSettings = {
    // General
    siteName: 'E-Avto Test',
    siteDescription: 'Online haydovchilik nazariyasi platformasi',
    supportEmail: 'support@e-avto-test.uz',
    supportPhone: '+998901234567',
    
    // Features
    enableRegistration: true,
    enableGoogleAuth: true,
    enableEmailVerification: true,
    requireEmailVerification: false,
    
    // Enrollment
    enforceEnrollment: true,
    freeTrialDays: 7,
    maxFreeTests: 3,
    
    // Test Settings
    defaultTestDuration: 2700, // 45 min
    defaultPassScore: 70,
    defaultMaxMistakes: 2,
    enablePracticeMode: true,
    enableTicketMode: true,
    
    // Payment
    enablePayments: true,
    paymentProvider: 'payme',
    currency: 'UZS',
    minOrderAmount: 10000,
    
    // Notifications
    enableEmailNotifications: true,
    enableInAppNotifications: true,
    
    // Security
    enableTwoFactor: true,
    maxLoginAttempts: 8,
    lockoutMinutes: 15,
    sessionTimeoutMinutes: 30,
    
    // Media
    enableVideoUpload: true,
    maxVideoSizeMB: 500,
    maxImageSizeMB: 5,
    enableDirectDelivery: true,
    
    // Leaderboard
    enableLeaderboard: true,
    leaderboardCacheSeconds: 60,
    leaderboardOptInRequired: true,
    
    // Maintenance
    maintenanceMode: false,
    maintenanceMessage: 'Tizim texnik xizmat ko\'rsatish rejimida',
    
    // Limits
    maxCoursesPerUser: 10,
    maxTestsPerDay: 50,
    maxGroupSize: 30,
  };
  
  // Load from database
  const stored = await prisma.platformSetting.findMany({
    select: { key: true, value: true },
  });
  
  const settings = { ...defaults };
  stored.forEach(({ key, value }) => {
    if (key === "enableTelegramAuth" || key === "enableTelegramNotifications") return;
    try {
      (settings as Record<string, unknown>)[key] = JSON.parse(value);
    } catch {
      // Keep default if parse fails
    }
  });
  
  await cache.set(SETTINGS_CACHE_KEY, settings, SETTINGS_CACHE_TTL);
  return settings;
};

/**
 * Update platform settings (admin only)
 */
export const updateSettings = async (
  actorId: string,
  updates: Partial<PlatformSettings>
): Promise<PlatformSettings> => {
  const before = await getSettings();
  
  // Validate critical settings
  if (updates.maxLoginAttempts !== undefined && updates.maxLoginAttempts < 3) {
    throw badRequest('maxLoginAttempts must be at least 3');
  }
  
  if (updates.defaultPassScore !== undefined && (updates.defaultPassScore < 50 || updates.defaultPassScore > 100)) {
    throw badRequest('defaultPassScore must be between 50 and 100');
  }
  
  if (updates.freeTrialDays !== undefined && updates.freeTrialDays < 0) {
    throw badRequest('freeTrialDays cannot be negative');
  }
  
  // Save to database
  const entries = Object.entries(updates).map(([key, value]) => ({
    key,
    value: JSON.stringify(value),
    updatedBy: actorId,
  }));
  
  await prisma.$transaction(
    entries.map(({ key, value, updatedBy }) =>
      prisma.platformSetting.upsert({
        where: { key },
        create: { key, value, updatedBy },
        update: { value, updatedBy, updatedAt: new Date() },
      })
    )
  );
  
  // Clear cache
  await cache.del(SETTINGS_CACHE_KEY);
  
  const after = await getSettings();
  
  // Audit log
  await writeAudit({
    actorId,
    action: 'platform.settings.update',
    entity: 'PlatformSettings',
    before,
    after,
  });
  
  return after;
};

/**
 * Reset settings to defaults
 */
export const resetSettings = async (actorId: string): Promise<PlatformSettings> => {
  await prisma.platformSetting.deleteMany({});
  await cache.del(SETTINGS_CACHE_KEY);
  
  await writeAudit({
    actorId,
    action: 'platform.settings.reset',
    entity: 'PlatformSettings',
  });
  
  return getSettings();
};

/**
 * Check if maintenance mode is active
 */
export const isMaintenanceMode = async (): Promise<boolean> => {
  const settings = await getSettings();
  return settings.maintenanceMode;
};

/**
 * Dashboard statistics for admin
 */
export interface DashboardStats {
  // Users
  totalUsers: number;
  activeUsers: number;
  newUsersToday: number;
  newUsersThisWeek: number;
  newUsersThisMonth: number;
  
  // Students & Teachers
  totalStudents: number;
  totalTeachers: number;
  
  // Courses & Content
  totalCourses: number;
  publishedCourses: number;
  totalLessons: number;
  totalQuestions: number;
  
  // Tests
  totalTests: number;
  testsToday: number;
  testsThisWeek: number;
  testsThisMonth: number;
  passRate: number; // percent
  
  // Enrollments
  totalEnrollments: number;
  activeEnrollments: number;
  
  // Revenue (if payments enabled)
  totalRevenue: number;
  revenueThisMonth: number;
  pendingOrders: number;
  
  // Groups & Attendance
  totalGroups: number;
  activeGroups: number;
  totalStudentsInGroups: number;
  
  // System Health
  databaseSize: string;
  storageUsed: string;
  cacheHitRate: number;
}

/**
 * Get dashboard statistics
 */
export const getDashboardStats = async (): Promise<DashboardStats> => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const thisWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  
  const [
    totalUsers,
    activeUsers,
    newUsersToday,
    newUsersThisWeek,
    newUsersThisMonth,
    totalStudents,
    totalTeachers,
    totalCourses,
    publishedCourses,
    totalLessons,
    totalQuestions,
    totalTests,
    testsToday,
    testsThisWeek,
    testsThisMonth,
    passedTests,
    totalEnrollments,
    activeEnrollments,
    _totalOrders,
    _paidOrders,
    pendingOrders,
    totalGroups,
    activeGroups,
    studentsInGroups,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({ where: { createdAt: { gte: today } } }),
    prisma.user.count({ where: { createdAt: { gte: thisWeek } } }),
    prisma.user.count({ where: { createdAt: { gte: thisMonth } } }),
    prisma.user.count({ where: { studentNumber: { not: null } } }),
    prisma.user.count({ where: { teacherNumber: { not: null } } }),
    prisma.course.count(),
    prisma.course.count({ where: { isPublished: true, archivedAt: null } }),
    prisma.lesson.count(),
    prisma.question.count(),
    prisma.test.count(),
    prisma.test.count({ where: { startedAt: { gte: today } } }),
    prisma.test.count({ where: { startedAt: { gte: thisWeek } } }),
    prisma.test.count({ where: { startedAt: { gte: thisMonth } } }),
    prisma.test.count({ where: { passed: true, finishedAt: { not: null } } }),
    prisma.enrollment.count(),
    prisma.enrollment.count({ where: { status: 'ACTIVE' } }),
    prisma.order.count(),
    prisma.order.count({ where: { status: 'PAID' } }),
    prisma.order.count({ where: { status: 'PENDING' } }),
    prisma.teacherGroup.count(),
    prisma.teacherGroup.count({ where: { status: 'ACTIVE' } }),
    prisma.groupMembership.count({ where: { leftAt: null } }),
  ]);
  
  const totalRevenue = await prisma.order.aggregate({
    where: { status: 'PAID' },
    _sum: { total: true },
  });
  
  const revenueThisMonth = await prisma.order.aggregate({
    where: { status: 'PAID', paidAt: { gte: thisMonth } },
    _sum: { total: true },
  });
  
  const finishedTests = await prisma.test.count({ where: { finishedAt: { not: null } } });
  const passRate = finishedTests > 0 ? Math.round((passedTests / finishedTests) * 100) : 0;
  
  return {
    totalUsers,
    activeUsers,
    newUsersToday,
    newUsersThisWeek,
    newUsersThisMonth,
    totalStudents,
    totalTeachers,
    totalCourses,
    publishedCourses,
    totalLessons,
    totalQuestions,
    totalTests,
    testsToday,
    testsThisWeek,
    testsThisMonth,
    passRate,
    totalEnrollments,
    activeEnrollments,
    totalRevenue: totalRevenue._sum.total || 0,
    revenueThisMonth: revenueThisMonth._sum.total || 0,
    pendingOrders,
    totalGroups,
    activeGroups,
    totalStudentsInGroups: studentsInGroups,
    databaseSize: 'N/A', // Requires database-specific query
    storageUsed: 'N/A', // Requires storage service query
    cacheHitRate: 0, // Requires Redis stats
  };
};

/**
 * Recent activity log for dashboard
 */
export interface RecentActivity {
  id: string;
  type: 'user' | 'test' | 'enrollment' | 'order' | 'course';
  action: string;
  description: string;
  userId?: string;
  userName?: string;
  timestamp: Date;
}

export const getRecentActivity = async (limit = 20): Promise<RecentActivity[]> => {
  const recentUsers = await prisma.user.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    select: { id: true, name: true, createdAt: true },
  });
  
  const recentTests = await prisma.test.findMany({
    take: 5,
    orderBy: { startedAt: 'desc' },
    select: { id: true, userId: true, passed: true, score: true, startedAt: true, user: { select: { name: true } } },
  });
  
  const recentEnrollments = await prisma.enrollment.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    select: { id: true, userId: true, createdAt: true, user: { select: { name: true } }, course: { select: { title: true } } },
  });
  
  const recentOrders = await prisma.order.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    select: { id: true, userId: true, status: true, total: true, createdAt: true, user: { select: { name: true } } },
  });
  
  const activities: RecentActivity[] = [
    ...recentUsers.map(u => ({
      id: u.id,
      type: 'user' as const,
      action: 'registration',
      description: `Yangi foydalanuvchi: ${u.name}`,
      userId: u.id,
      userName: u.name,
      timestamp: u.createdAt,
    })),
    ...recentTests.map(t => ({
      id: t.id,
      type: 'test' as const,
      action: t.passed ? 'test_passed' : 'test_failed',
      description: `${t.user.name} - Test ${t.passed ? 'topshirildi' : 'topshirilmadi'} (${t.score}%)`,
      userId: t.userId,
      userName: t.user.name,
      timestamp: t.startedAt,
    })),
    ...recentEnrollments.map(e => ({
      id: e.id,
      type: 'enrollment' as const,
      action: 'course_enrolled',
      description: `${e.user.name} - ${(e.course as { title: string }).title} kursiga yozildi`,
      userId: e.userId,
      userName: e.user.name,
      timestamp: e.createdAt,
    })),
    ...recentOrders.map(o => ({
      id: o.id,
      type: 'order' as const,
      action: `order_${o.status.toLowerCase()}`,
      description: `${o.user.name} - ${o.total.toLocaleString()} UZS to'lov`,
      userId: o.userId,
      userName: o.user.name,
      timestamp: o.createdAt,
    })),
  ];
  
  return activities
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .slice(0, limit);
};
