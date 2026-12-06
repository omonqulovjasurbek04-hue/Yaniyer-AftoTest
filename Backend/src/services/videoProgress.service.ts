import { prisma } from "../config/database";
import { badRequest, forbidden, notFound } from "../utils/errors";
import { canAccessLesson } from "./access.service";

/**
 * Server-side video progress tracking with heartbeat validation.
 * Prevents progress manipulation by validating timestamps and realistic playback.
 */

interface HeartbeatInput {
  lessonId: string;
  currentTime: number; // seconds
  duration: number; // total video duration in seconds
}

interface ProgressSession {
  userId: string;
  lessonId: string;
  lastHeartbeat: number; // timestamp
  lastPosition: number; // seconds
  totalWatched: number; // accumulated seconds
  sessionStart: number; // timestamp
}

// In-memory session tracking (use Redis in production for multi-instance support)
const activeSessions = new Map<string, ProgressSession>();

const SESSION_KEY = (userId: string, lessonId: string) => `${userId}:${lessonId}`;
const MAX_HEARTBEAT_INTERVAL = 35; // seconds (expect heartbeat every 30s, allow 5s tolerance)
const MAX_PLAYBACK_SPEED = 2.5; // maximum realistic playback speed
const MIN_COMPLETION_PERCENT = 80; // lesson is "completed" after watching 80%
const HEARTBEAT_INTERVAL = 30; // expected client heartbeat interval in seconds

/**
 * Record a video heartbeat. Validates realistic progress and updates watch time.
 * Called by the client every 30 seconds while the video is playing.
 */
export const recordHeartbeat = async (
  userId: string,
  input: HeartbeatInput,
  role = "USER"
): Promise<{ watched: number; completed: boolean }> => {
  const viewer = { userId, role };
  const { lessonId, currentTime, duration } = input;

  // Validate access
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: { id: true, courseId: true, duration: true },
  });
  if (!lesson) throw notFound("Lesson not found");
  if (!(await canAccessLesson(viewer, lesson))) {
    throw forbidden("You don't have access to this lesson");
  }

  // Validate input
  if (currentTime < 0 || currentTime > duration) {
    throw badRequest("Invalid current time");
  }
  if (duration > 0 && Math.abs(duration - lesson.duration) > 5) {
    throw badRequest("Duration mismatch");
  }

  const now = Date.now();
  const sessionKey = SESSION_KEY(userId, lessonId);
  const session = activeSessions.get(sessionKey);

  let watchedDelta = 0;

  if (!session) {
    // New session - first heartbeat
    activeSessions.set(sessionKey, {
      userId,
      lessonId,
      lastHeartbeat: now,
      lastPosition: currentTime,
      totalWatched: 0,
      sessionStart: now,
    });
    watchedDelta = Math.min(currentTime, HEARTBEAT_INTERVAL); // count initial position (up to one interval)
  } else {
    // Existing session - validate and update
    const timeSinceLastHeartbeat = (now - session.lastHeartbeat) / 1000; // seconds

    // Check heartbeat is not too late (user may have paused)
    if (timeSinceLastHeartbeat > MAX_HEARTBEAT_INTERVAL) {
      // Session expired, treat as new
      session.lastHeartbeat = now;
      session.lastPosition = currentTime;
      session.sessionStart = now;
      watchedDelta = 0;
    } else {
      // Calculate realistic progress
      const positionChange = currentTime - session.lastPosition;
      const maxRealisticProgress = timeSinceLastHeartbeat * MAX_PLAYBACK_SPEED;

      // Seeking forward is allowed, but we only count time actually watched
      if (positionChange > maxRealisticProgress) {
        // User seeked forward - count the elapsed real time, not the position jump
        watchedDelta = Math.max(0, Math.min(timeSinceLastHeartbeat, duration - session.totalWatched));
      } else if (positionChange >= 0) {
        // Normal playback or slight seek forward
        watchedDelta = Math.min(positionChange, maxRealisticProgress);
      } else {
        // User seeked backward - count the time since last heartbeat
        watchedDelta = Math.max(0, Math.min(timeSinceLastHeartbeat, HEARTBEAT_INTERVAL));
      }

      session.lastHeartbeat = now;
      session.lastPosition = currentTime;
      session.totalWatched += watchedDelta;
    }
  }

  // Update database
  const progress = await prisma.lessonProgress.upsert({
    where: {
      userId_lessonId: { userId, lessonId },
    },
    create: {
      userId,
      lessonId,
      watchedSeconds: Math.round(watchedDelta),
      percent: duration > 0 ? Math.min(100, Math.round((watchedDelta / duration) * 100)) : 0,
      completed: false,
      lastWatchAt: new Date(),
    },
    update: {
      watchedSeconds: {
        increment: Math.round(watchedDelta),
      },
      lastWatchAt: new Date(),
    },
  });

  // Calculate completion
  const totalWatched = progress.watchedSeconds;
  const percent = duration > 0 ? Math.min(100, Math.round((totalWatched / duration) * 100)) : 0;
  const completed = percent >= MIN_COMPLETION_PERCENT;

  // Update completion status if reached threshold
  if (completed && !progress.completed) {
    await prisma.lessonProgress.update({
      where: { id: progress.id },
      data: { completed: true, percent },
    });
  } else if (percent !== progress.percent) {
    await prisma.lessonProgress.update({
      where: { id: progress.id },
      data: { percent },
    });
  }

  return { watched: totalWatched, completed };
};

/**
 * End a video session (user closed the player or navigated away).
 * Cleans up the in-memory session.
 */
export const endSession = (userId: string, lessonId: string): void => {
  const sessionKey = SESSION_KEY(userId, lessonId);
  activeSessions.delete(sessionKey);
};

/**
 * Get current progress for a lesson.
 */
export const getProgress = async (
  userId: string,
  lessonId: string
): Promise<{ watched: number; percent: number; completed: boolean } | null> => {
  const progress = await prisma.lessonProgress.findUnique({
    where: { userId_lessonId: { userId, lessonId } },
    select: { watchedSeconds: true, percent: true, completed: true },
  });

  if (!progress) return null;

  return {
    watched: progress.watchedSeconds,
    percent: progress.percent,
    completed: progress.completed,
  };
};

/**
 * Cleanup expired sessions (call periodically, e.g., every 5 minutes).
 * Sessions older than 1 hour are removed.
 */
export const cleanupExpiredSessions = (): number => {
  const now = Date.now();
  const expiredThreshold = 60 * 60 * 1000; // 1 hour
  let cleaned = 0;

  for (const [key, session] of activeSessions.entries()) {
    if (now - session.lastHeartbeat > expiredThreshold) {
      activeSessions.delete(key);
      cleaned++;
    }
  }

  return cleaned;
};

// Cleanup job (run every 5 minutes)
setInterval(() => {
  const cleaned = cleanupExpiredSessions();
  if (cleaned > 0) {
    console.log(`Cleaned up ${cleaned} expired video sessions`);
  }
}, 5 * 60 * 1000);
