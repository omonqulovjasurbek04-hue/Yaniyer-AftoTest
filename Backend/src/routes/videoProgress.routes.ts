import { Router } from "express";
import { z } from "zod";
import { AuthRequest, authMiddleware, requireUserId } from "../middleware/auth.middleware";
import { asyncHandler } from "../middleware/asyncHandler";
import * as videoProgressService from "../services/videoProgress.service";
import { success } from "../utils/apiResponse";

const router = Router();

const heartbeatSchema = z.object({
  lessonId: z.string().uuid(),
  currentTime: z.number().min(0),
  duration: z.number().min(0),
});

/**
 * POST /api/video/heartbeat
 * Record video playback progress (called every 30s by the player).
 */
router.post(
  "/heartbeat",
  asyncHandler(authMiddleware),
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const input = heartbeatSchema.parse(req.body);

    const result = await videoProgressService.recordHeartbeat(
      userId,
      input,
      (req as AuthRequest).user!.role
    );

    success(res, result);
  })
);

/**
 * POST /api/video/end-session
 * End a video session (cleanup when player is closed).
 */
router.post(
  "/end-session",
  asyncHandler(authMiddleware),
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const { lessonId } = z.object({ lessonId: z.string().uuid() }).parse(req.body);

    videoProgressService.endSession(userId, lessonId);

    success(res, { ended: true });
  })
);

/**
 * GET /api/video/:lessonId/progress
 * Get current progress for a lesson.
 */
router.get(
  "/:lessonId/progress",
  asyncHandler(authMiddleware),
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const { lessonId } = z.object({ lessonId: z.string().uuid() }).parse(req.params);

    const progress = await videoProgressService.getProgress(userId, lessonId);

    success(res, progress || { watched: 0, percent: 0, completed: false });
  })
);

export default router;
