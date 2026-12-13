import fs from "fs/promises";
import path from "path";
import { Request, Response, Router } from "express";
import { authMiddleware, AuthRequest } from "../middleware/auth.middleware";
import { asyncHandler } from "../middleware/asyncHandler";
import { env } from "../config/env";
import { signMediaToken, verifyMediaToken } from "../lib/media/signing";
import { hlsContentType, hlsFile } from "../lib/media/keys";
import { QUESTION_HLS_ID_RE, deriveQuestionHlsKey, questionHlsSecret } from "../lib/media/questionHls";
import { canWatchQuestionVideos } from "../services/access.service";
import { hasActiveSession } from "../services/session.service";
import { writeAudit } from "../services/audit.service";
import { recordVideoFetch } from "../services/videoAnomaly.service";
import { isGrantRevoked, registerGrant } from "../services/videoConcurrency.service";
import { prisma } from "../config/database";
import { videoAccessRateLimiter } from "../middleware/rateLimit.middleware";
import { readCookie } from "../utils/cookies";
import { redactUrl } from "../utils/redact";

export const questionHlsRoutes = Router();
const hlsRoot = path.resolve(process.env.AVTOTEST_DATA_DIR || path.join(__dirname, "../../../Data"), "hls");
const settingsFile = path.resolve(process.env.AVTOTEST_DATA_DIR || path.join(__dirname, "../../../Data"), "web", "settings.json");
const secret = questionHlsSecret;

/** Tickets whose question videos are free for every signed-in user (settings.json freeVideoTickets). Unreadable settings = none free. */
export const freeVideoTickets = async (): Promise<number[]> => {
  try {
    const tickets = JSON.parse(await fs.readFile(settingsFile, "utf8")).freeVideoTickets;
    return Array.isArray(tickets) ? tickets.filter(Number.isInteger) : [];
  } catch {
    return [];
  }
};
const isFreeClip = async (id: string) => (await freeVideoTickets()).includes(Number(id.split("_")[0]));
const existing = async (file: string) => (await fs.stat(file).catch(() => null))?.isFile() === true;
const qualityHeights = [360, 480, 720, 1080];
const COOKIE = "eavto_qv";
const SESSION_COOKIE = "eavto_qv2";
const cookiePath = "/api/content/hls";
const ttlSeconds = () => Math.max(300, Math.min(env.MEDIA_URL_TTL_SECONDS || 900, 900));

type DenialReason = "cross_site" | "missing_cookie" | "bad_cookie" | "wrong_user" | "wrong_session" | "revoked" | "suspicious";
const lastDenied = new Map<string, number>();
const logDenied = (req: Request, entry: { assetId: string; reason: DenialReason; userId?: string; sessionId?: string }) => {
  const key = `${entry.userId ?? "anon"}:${entry.sessionId ?? ""}:${entry.assetId}:${entry.reason}`;
  const now = Date.now();
  if (now - (lastDenied.get(key) ?? 0) < 60000) return;
  lastDenied.set(key, now);
  if (lastDenied.size > 500) for (const [seen, at] of lastDenied) if (now - at >= 60000) lastDenied.delete(seen);
  console.warn(JSON.stringify({
    event: "question_video.playback_denied",
    assetId: entry.assetId,
    reason: entry.reason,
    fetchSite: req.get("sec-fetch-site") ?? null,
    url: redactUrl(req.originalUrl),
  }));
};

const availableQualities = async (id: string): Promise<number[]> => {
  const folder = path.join(hlsRoot, id);
  const master = await fs.readFile(path.join(folder, "master.m3u8"), "utf8").catch(() => "");
  if (!master) return [];
  const paths = new Set(master.split(/\r?\n/).map(line => line.trim()));
  const found = await Promise.all(qualityHeights.map(async height =>
    paths.has(`${height}p/index.m3u8`) && await existing(path.join(folder, `${height}p`, "index.m3u8")) ? height : null,
  ));
  return found.filter((height): height is number => height !== null);
};

const hasPlaybackProof = (req: Request, claims: ReturnType<typeof verifyMediaToken>): boolean => {
  const assetId = claims?.assetId ?? "unknown";
  if (!claims?.sessionId) {
    logDenied(req, { assetId, reason: "wrong_session" });
    return false;
  }
  const fetchSite = req.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") {
    logDenied(req, { assetId, reason: "cross_site", userId: claims.userId, sessionId: claims.sessionId });
    return false;
  }
  const cookie = readCookie(req, COOKIE);
  if (!cookie) {
    logDenied(req, { assetId, reason: "missing_cookie", userId: claims.userId, sessionId: claims.sessionId });
    return false;
  }
  const proof = verifyMediaToken(secret(), cookie);
  if (!proof || proof.kind !== "VIDEO" || proof.assetId !== "question-playback") {
    logDenied(req, { assetId, reason: "bad_cookie", userId: claims.userId, sessionId: claims.sessionId });
    return false;
  }
  if (proof.userId !== claims.userId) {
    logDenied(req, { assetId, reason: "wrong_user", userId: claims.userId, sessionId: claims.sessionId });
    return false;
  }
  if (proof.sessionId !== claims.sessionId) {
    logDenied(req, { assetId, reason: "wrong_session", userId: claims.userId, sessionId: claims.sessionId });
    return false;
  }
  return true;
};

const sessionClaims = (req: Request, id: string) => {
  const assetId = `question:${id}`;
  const fetchSite = req.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") {
    logDenied(req, { assetId, reason: "cross_site" });
    return null;
  }
  const cookie = readCookie(req, SESSION_COOKIE);
  if (!cookie) {
    logDenied(req, { assetId, reason: "missing_cookie" });
    return null;
  }
  const claims = verifyMediaToken(secret(), cookie);
  if (claims?.kind !== "VIDEO" || claims.assetId !== assetId || !claims.sessionId) {
    logDenied(req, { assetId, reason: "bad_cookie", userId: claims?.userId, sessionId: claims?.sessionId });
    return null;
  }
  return claims;
};

/**
 * A grant cookie lives up to 15 minutes. Playlists and keys (not every segment) re-check that the
 * account is still active, the sign-in session was not revoked and, for paid clips, the tariff is still valid.
 */
const stillEntitled = async (claims: { userId: string; sessionId?: string }, id: string): Promise<boolean> => {
  if (!claims.sessionId) return false;
  const user = await prisma.user.findUnique({ where: { id: claims.userId }, select: { role: true, isActive: true, tokenVersion: true } });
  if (!user?.isActive) return false;
  if (!(await hasActiveSession(claims.userId, claims.sessionId, user.tokenVersion))) return false;
  return (await isFreeClip(id)) || canWatchQuestionVideos({ userId: claims.userId, role: user.role });
};

const isKeyFile = (file: string) => file === "key.bin" || file.endsWith("/key.bin");

const sendHlsFile = async (res: Response, id: string, requested: string) => {
  const file = hlsFile(requested);
  if (!file) return res.sendStatus(404);
  res.set({ "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin" });
  if (isKeyFile(file)) {
    const playlist = await fs.readFile(path.join(hlsRoot, id, file.replace(/key\.bin$/, "index.m3u8")), "utf8").catch(() => "");
    if (!playlist.includes("#EXT-X-KEY:METHOD=AES-128")) return res.sendStatus(404);
    res.set("Content-Type", "application/octet-stream");
    return res.send(deriveQuestionHlsKey(secret(), id));
  }
  const absolute = path.join(hlsRoot, id, file);
  if (!(await existing(absolute))) return res.sendStatus(404);
  res.set("Content-Type", hlsContentType(file));
  return res.sendFile(absolute);
};

questionHlsRoutes.get(
  "/availability",
  asyncHandler(authMiddleware),
  asyncHandler(async (_req, res) => {
    const ids = await Promise.all(
      Array.from({ length: 20 }, async (_, i) => {
        const id = `1_${i + 1}`;
        return (await availableQualities(id)).length > 0 ? id : null;
      })
    );
    res.set("Cache-Control", "private, no-store").json({ ids: ids.filter(Boolean) });
  })
);

questionHlsRoutes.post(
  "/:id/access",
  asyncHandler(authMiddleware),
  videoAccessRateLimiter,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = req.params.id;
    if (!QUESTION_HLS_ID_RE.test(id)) return res.sendStatus(404);
    const free = await isFreeClip(id);
    if (!free && !(await canWatchQuestionVideos(req.user!))) return res.sendStatus(403);
    const qualities = await availableQualities(id);
    // Only encrypted HLS is ever served; there is no plain MP4 fallback.
    if (qualities.length === 0) return res.sendStatus(404);
    const marker = typeof req.body?.marker === "string" && /^[A-Z0-9]{4,12}$/.test(req.body.marker) ? req.body.marker : undefined;
    if (marker) console.info(JSON.stringify({
      event: "question_video.playback_grant",
      assetId: `question:${id}`,
      marker,
    }));
    const ttl = ttlSeconds();
    const exp = Math.floor(Date.now() / 1000) + ttl;
    const scoped = { kind: "VIDEO" as const, userId: req.user!.userId, sessionId: req.user!.sessionId, exp };
    const { gid, evictedSessions } = registerGrant(req.user!.userId, req.user!.sessionId, `question:${id}`, ttl);
    if (evictedSessions.length) {
      // Concurrent-session cap reached: the oldest device lost its grants (policy: revoke oldest).
      await writeAudit({ actorId: req.user!.userId, action: "video.session_evicted", entity: "User", entityId: req.user!.userId, after: { evictedSessions: evictedSessions.length, assetId: `question:${id}` } }).catch(() => undefined);
    }
    const proof = signMediaToken(secret(), { ...scoped, assetId: `question:${id}`, ent: free ? "free" : "paid", gid });
    const route = `play/${id}`;
    res.cookie(SESSION_COOKIE, proof, {
      httpOnly: true,
      sameSite: "strict",
      secure: env.NODE_ENV === "production",
      path: `${cookiePath}/session/${route}`,
      maxAge: ttl * 1000,
    });
    res.set("Cache-Control", "private, no-store").json({
      url: `${cookiePath}/session/${route}/master.m3u8`,
      type: "hls",
      qualities,
    });
  })
);

/**
 * The player reports that its watermark was removed, hidden or restyled (2.1). This is a deterrent
 * signal from an untrusted client: it only writes an audit entry (shown in the admin suspicious list),
 * it never grants or revokes anything by itself.
 */
questionHlsRoutes.post(
  "/:id/tamper",
  asyncHandler(authMiddleware),
  videoAccessRateLimiter,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = req.params.id;
    if (!QUESTION_HLS_ID_RE.test(id)) return res.sendStatus(404);
    const reason = ["removed", "hidden", "restyled"].includes(req.body?.reason) ? req.body.reason : "unknown";
    await writeAudit({
      actorId: req.user!.userId,
      action: "video.watermark_tamper",
      entity: "User",
      entityId: req.user!.userId,
      after: { assetId: `question:${id}`, reason },
      reason: "watermark tampering reported by the player",
    }).catch(() => undefined);
    res.sendStatus(204);
  })
);

questionHlsRoutes.get("/session/play/:id/:file(*)", asyncHandler(async (req, res) => {
  const id = req.params.id;
  if (!QUESTION_HLS_ID_RE.test(id)) return res.sendStatus(404);
  const claims = sessionClaims(req, id);
  if (!claims) return res.sendStatus(403);
  const file = req.params.file;
  if (isGrantRevoked(claims.gid)) {
    logDenied(req, { assetId: `question:${id}`, reason: "revoked", userId: claims.userId, sessionId: claims.sessionId });
    return res.sendStatus(403);
  }
  const kind = isKeyFile(file) ? "key" : file.endsWith(".m3u8") ? "playlist" : "segment";
  if (await recordVideoFetch({ userId: claims.userId, sessionId: claims.sessionId, assetId: `question:${id}`, ip: req.ip ?? "", file: kind })) {
    logDenied(req, { assetId: `question:${id}`, reason: "suspicious", userId: claims.userId, sessionId: claims.sessionId });
    return res.sendStatus(403);
  }
  if (file.endsWith(".m3u8") || isKeyFile(file)) {
    if (!(await stillEntitled(claims, id))) {
      logDenied(req, { assetId: `question:${id}`, reason: "revoked", userId: claims.userId, sessionId: claims.sessionId });
      return res.sendStatus(403);
    }
    if (isKeyFile(file)) {
      // Every key hand-out is auditable; a failed audit write must not break playback.
      await writeAudit({ actorId: claims.userId, action: "question_video.key", entity: "QuestionVideo", entityId: id }).catch(() => undefined);
    }
  }
  return sendHlsFile(res, id, file);
}));

questionHlsRoutes.get(
  "/play/:token/:file(*)",
  asyncHandler(async (req, res) => {
    const claims = verifyMediaToken(secret(), req.params.token);
    if (!claims || claims.kind !== "VIDEO") return res.sendStatus(404);

    const id = claims.assetId.startsWith("question:") ? claims.assetId.slice("question:".length) : "";
    if (!QUESTION_HLS_ID_RE.test(id)) return res.sendStatus(404);

    if (!hasPlaybackProof(req, claims)) return res.sendStatus(403);

    return sendHlsFile(res, id, req.params.file);
  })
);
