import { Router, Response } from "express";
import { z } from "zod";
import { prisma } from "../config/database";
import { authMiddleware, AuthRequest } from "../middleware/auth.middleware";
import { requirePermission } from "../middleware/admin.middleware";
import { asyncHandler } from "../middleware/asyncHandler";
import { paginated } from "../utils/apiResponse";
import { getPagination } from "../utils/pagination";

/** Read-only audit trail (audit:read — ADMIN, SUPERADMIN). The log itself is append-only: no update/delete endpoints exist. */
const router = Router();
router.use(asyncHandler(authMiddleware));
router.use(requirePermission("audit:read"));

/**
 * Accounts flagged by question-video protection (video.suspicious = anomaly detector,
 * video.watermark_tamper = player reported watermark removal). Read-only, newest first.
 */
router.get(
  "/video-suspicious",
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const q = z.object({ days: z.coerce.number().int().min(1).max(365).optional() }).parse(req.query);
    const since = new Date(Date.now() - (q.days ?? 30) * 24 * 60 * 60 * 1000);
    const rows = await prisma.auditLog.findMany({
      where: { action: { in: ["video.suspicious", "video.watermark_tamper"] }, createdAt: { gte: since }, actorId: { not: null } },
      orderBy: { createdAt: "desc" },
      take: 2000,
      select: { actorId: true, action: true, after: true, createdAt: true },
    });
    const byUser = new Map<string, { userId: string; suspicious: number; tamper: number; lastAt: Date; lastDetail: unknown }>();
    for (const r of rows) {
      const entry = byUser.get(r.actorId!) ?? { userId: r.actorId!, suspicious: 0, tamper: 0, lastAt: r.createdAt, lastDetail: r.after };
      if (r.action === "video.suspicious") entry.suspicious += 1;
      else entry.tamper += 1;
      byUser.set(r.actorId!, entry);
    }
    const users = await prisma.user.findMany({ where: { id: { in: [...byUser.keys()] } }, select: { id: true, name: true, role: true, isActive: true } });
    const info = new Map(users.map((u) => [u.id, u]));
    const accounts = [...byUser.values()]
      .map((e) => ({ ...e, user: info.get(e.userId) ?? null }))
      .sort((a, b) => b.suspicious * 3 + b.tamper - (a.suspicious * 3 + a.tamper));
    res.set("Cache-Control", "private, no-store").json({ since, accounts });
  })
);

router.get(
  "/",
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const q = z
      .object({
        page: z.coerce.number().int().min(1).optional(),
        limit: z.coerce.number().int().min(1).max(100).optional(),
        entity: z.string().trim().max(60).optional(),
        action: z.string().trim().max(80).optional(),
        actorId: z.string().uuid().optional(),
      })
      .parse(req.query);
    const { page, limit, skip, take } = getPagination(q.page, q.limit ?? 25);
    const where = {
      ...(q.entity ? { entity: q.entity } : {}),
      ...(q.action ? { action: { contains: q.action, mode: "insensitive" as const } } : {}),
      ...(q.actorId ? { actorId: q.actorId } : {}),
    };
    const [rows, total] = await Promise.all([
      prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip, take }),
      prisma.auditLog.count({ where }),
    ]);
    const actorIds = [...new Set(rows.map((r) => r.actorId).filter((x): x is string => Boolean(x)))];
    const actors = await prisma.user.findMany({ where: { id: { in: actorIds } }, select: { id: true, name: true, role: true } });
    const byId = new Map(actors.map((a) => [a.id, a]));
    paginated(res, rows.map((r) => ({ ...r, actor: r.actorId ? byId.get(r.actorId) ?? null : null })), { page, limit, total });
  })
);

export default router;
