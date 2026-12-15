import { Router, Response } from "express";
import { z } from "zod";
import * as student from "../services/student.service";
import * as notifications from "../services/notification.service";
import * as practice from "../services/practice.service";
import { courseAccessSummary } from "../services/access.service";
import { studentGroups } from "../services/group.service";
import { recordStudyTime, weekStudyTime } from "../services/studyTime.service";
import { authMiddleware, requireUserId, AuthRequest } from "../middleware/auth.middleware";
import { asyncHandler } from "../middleware/asyncHandler";
import { success } from "../utils/apiResponse";
import { languageSchema } from "../lib/languages";

import { prisma } from "../config/database";
const router = Router();
router.use("/me", asyncHandler(authMiddleware));

const ids = z.array(z.string().max(64)).max(10000);
const counts = z.record(z.string(), z.number().int());
const progressValue = z.discriminatedUnion("key", [
  z.object({ key: z.literal("stats"), value: counts }),
  z.object({ key: z.literal("mist"), value: ids }),
  z.object({ key: z.literal("saved"), value: ids }),
  z.object({ key: z.literal("tk"), value: z.record(z.string().regex(/^\d+$/), z.number().int().min(0).max(10000)).nullable() }),
  z.object({ key: z.literal("rec"), value: counts }),
  z.object({ key: z.literal("mar"), value: z.object({ order: ids, grades: z.record(z.string(), z.boolean()).optional(), ans: z.record(z.string(), z.number().int()), i: z.number().int() }).nullable() })
]);
router.get("/me/avtotest", asyncHandler(async (req: AuthRequest, res: Response) => {
  const rows = await prisma.avtotestProgress.findMany({ where: { userId: requireUserId(req) } });
  res.set("Cache-Control", "no-store");
  success(res, Object.fromEntries(rows.map(row => [row.key, row.value])));
}));
router.put("/me/avtotest", asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = requireUserId(req);
  const { key, value } = progressValue.parse(req.body);
  if (key === "tk" && value !== null) {
    // Keep the best score per ticket even when two devices submit older snapshots.
    await prisma.$executeRaw`INSERT INTO avtotest_progress ("userId", key, value)
      VALUES (${userId}, 'tk', ${JSON.stringify(value)}::jsonb)
      ON CONFLICT ("userId", key) DO UPDATE SET value = (
        SELECT coalesce(jsonb_object_agg(ticket, score), '{}'::jsonb) FROM (
          SELECT entry.key AS ticket, max(entry.value::int) AS score
          FROM (SELECT * FROM jsonb_each_text(avtotest_progress.value)
                UNION ALL SELECT * FROM jsonb_each_text(EXCLUDED.value)) entry
          GROUP BY entry.key
        ) scores
      )`;
  } else if (value === null) await prisma.avtotestProgress.deleteMany({ where: { userId, key } });
  else await prisma.avtotestProgress.upsert({
    where: { userId_key: { userId, key } }, create: { userId, key, value }, update: { value }
  });
  success(res, { saved: true });
}));
router.get("/me/avtotest-plan", asyncHandler(async (req: AuthRequest, res: Response) => {
  const rows = await student.listEnrollments(requireUserId(req));
  for (const plan of ["video", "oddiy"]) {
    const packageId = process.env["AVTOTEST_" + plan.toUpperCase() + "_PACKAGE_ID"];
    const active = rows.find(row => packageId && row.packageId === packageId && row.isActive);
    if (active) { success(res, { plan, expires: active.expiresAt?.getTime() ?? null }); return; }
  }
  success(res, { plan: "free", expires: null });
}));

router.get("/me/enrollments", asyncHandler(async (req: AuthRequest, res: Response) => {
  success(res, await student.listEnrollments(requireUserId(req)));
}));

// Which courses the student may open (purchased and active); the UI locks lessons and tests of the rest.
router.get("/me/course-access", asyncHandler(async (req: AuthRequest, res: Response) => {
  requireUserId(req);
  success(res, await courseAccessSummary(req.user!));
}));

// The student's groups with their rhythm (juft/toq kunlar) and lesson time, for the dashboard.
router.get("/me/groups", asyncHandler(async (req: AuthRequest, res: Response) => {
  success(res, await studentGroups(requireUserId(req)));
}));

// Study time: the lesson/test page reports what it counted; the server credits only real elapsed time.
const studyBeatSchema = z.object({ kind: z.enum(["lesson", "test"]), seconds: z.number().int().min(1).max(600) }).strict();
router.post("/me/study-time", asyncHandler(async (req: AuthRequest, res: Response) => {
  const { kind, seconds } = studyBeatSchema.parse(req.body);
  success(res, await recordStudyTime(requireUserId(req), kind, seconds));
}));
router.get("/me/study-time/week", asyncHandler(async (req: AuthRequest, res: Response) => {
  success(res, await weekStudyTime(requireUserId(req)));
}));

router.get("/me/notifications", asyncHandler(async (req: AuthRequest, res: Response) => {
  success(res, await student.listNotifications(requireUserId(req)));
}));

router.post("/me/notifications/read-all", asyncHandler(async (req: AuthRequest, res: Response) => {
  success(res, await student.markAllNotificationsRead(requireUserId(req)));
}));

router.post("/me/notifications/:id/read", asyncHandler(async (req: AuthRequest, res: Response) => {
  success(res, await student.markNotificationRead(requireUserId(req), z.string().uuid().parse(req.params.id)));
}));

router.get("/me/notification-preferences", asyncHandler(async (req: AuthRequest, res: Response) => {
  success(res, await notifications.getPreferences(requireUserId(req)));
}));

router.put("/me/notification-preferences", asyncHandler(async (req: AuthRequest, res: Response) => {
  const body = z.object({ inApp: z.boolean().optional(), email: z.boolean().optional(), attendance: z.boolean().optional(), language: languageSchema.optional() }).strict().parse(req.body);
  success(res, await notifications.savePreferences(requireUserId(req), body));
}));

// Practice lists: own mistakes (derived from answers) and bookmarked questions.
router.get("/me/practice", asyncHandler(async (req: AuthRequest, res: Response) => {
  success(res, await practice.practiceSummary(requireUserId(req)));
}));

router.put("/me/saved-questions/:questionId", asyncHandler(async (req: AuthRequest, res: Response) => {
  success(res, await practice.saveQuestion(requireUserId(req), z.string().uuid().parse(req.params.questionId)));
}));

router.delete("/me/saved-questions/:questionId", asyncHandler(async (req: AuthRequest, res: Response) => {
  success(res, await practice.unsaveQuestion(requireUserId(req), z.string().uuid().parse(req.params.questionId)));
}));

export default router;
