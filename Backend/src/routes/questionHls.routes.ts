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
import { videoAccessRateLimiter } from "../middleware/rateLimit.middleware";
import { readCookie } from "../utils/cookies";
import { redactUrl } from "../utils/redact";

export const questionHlsRoutes = Router();
const hlsRoot = path.resolve(process.env.AVTOTEST_DATA_DIR || path.join(__dirname, "../../../Data"), "hls");
const videoRoot = path.resolve(process.env.AVTOTEST_DATA_DIR || path.join(__dirname, "../../../Data"), "videos");
const secret = questionHlsSecret;
const existing = async (file: string) => (await fs.stat(file).catch(() => null))?.isFile() === true;
const qualityHeights = [360, 480, 720, 1080];
const COOKIE = "eavto_qv";
const SESSION_COOKIE = "eavto_qv2";
const cookiePath = "/api/content/hls";
const ttlSeconds = () => Math.max(300, Math.min(env.MEDIA_URL_TTL_SECONDS || 900, 900));

type DenialReason = "cross_site" | "missing_cookie" | "bad_cookie" | "wrong_user" | "wrong_session";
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

const sendHlsFile = async (res: Response, id: string, requested: string) => {
  const file = hlsFile(requested);
  if (!file) return res.sendStatus(404);
  res.set({ "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin" });
  if (file === "key.bin" || file.endsWith("/key.bin")) {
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

/** A <video> element sends Sec-Fetch-Dest: video; a script fetch() sends "empty". Browsers that omit the header are let through (no cookie, no access anyway). */
export const isVideoElementRequest = (dest: string | undefined): boolean => dest === undefined || dest === "video";

const sendMp4 = async (res: Response, id: string) => {
  const absolute = path.join(videoRoot, `${id}.mp4`);
  if (!(await existing(absolute))) return res.sendStatus(404);
  res.set({ "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin" });
  return res.type("mp4").sendFile(absolute, { acceptRanges: true });
};

questionHlsRoutes.get(
  "/availability",
  asyncHandler(authMiddleware),
  asyncHandler(async (_req, res) => {
    const ids = await Promise.all(
      Array.from({ length: 20 }, async (_, i) => {
        const id = `1_${i + 1}`;
        return (await availableQualities(id)).length > 0 || (await existing(path.join(videoRoot, `${id}.mp4`))) ? id : null;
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
    if (!(await canWatchQuestionVideos(req.user!))) return res.sendStatus(403);
    const qualities = await availableQualities(id);
    const hls = qualities.length > 0;
    if (!hls && !(await existing(path.join(videoRoot, `${id}.mp4`)))) return res.sendStatus(404);
    const marker = typeof req.body?.marker === "string" && /^[A-Z0-9]{4,12}$/.test(req.body.marker) ? req.body.marker : undefined;
    if (marker) console.info(JSON.stringify({
      event: "question_video.playback_grant",
      assetId: `question:${id}`,
      marker,
    }));
    const ttl = ttlSeconds();
    const exp = Math.floor(Date.now() / 1000) + ttl;
    const scoped = { kind: "VIDEO" as const, userId: req.user!.userId, sessionId: req.user!.sessionId, exp };
    const proof = signMediaToken(secret(), { ...scoped, assetId: `question:${id}` });
    const route = hls ? `play/${id}` : `mp4/${id}`;
    res.cookie(SESSION_COOKIE, proof, {
      httpOnly: true,
      sameSite: "strict",
      secure: env.NODE_ENV === "production",
      path: `${cookiePath}/session/${route}`,
      maxAge: ttl * 1000,
    });
    res.set("Cache-Control", "private, no-store").json({
      url: hls ? `${cookiePath}/session/${route}/master.m3u8` : `${cookiePath}/session/${route}`,
      type: hls ? "hls" : "mp4",
      qualities,
    });
  })
);

questionHlsRoutes.get("/session/play/:id/:file(*)", asyncHandler(async (req, res) => {
  const id = req.params.id;
  if (!QUESTION_HLS_ID_RE.test(id)) return res.sendStatus(404);
  if (!sessionClaims(req, id)) return res.sendStatus(403);
  return sendHlsFile(res, id, req.params.file);
}));

questionHlsRoutes.get("/session/mp4/:id", asyncHandler(async (req, res) => {
  const id = req.params.id;
  if (!QUESTION_HLS_ID_RE.test(id)) return res.sendStatus(404);
  if (!isVideoElementRequest(req.get("sec-fetch-dest"))) return res.sendStatus(403);
  if (!sessionClaims(req, id)) return res.sendStatus(403);
  return sendMp4(res, id);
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

questionHlsRoutes.get("/mp4/:token", asyncHandler(async (req, res) => {
  const claims = verifyMediaToken(secret(), req.params.token);
  const id = claims?.assetId?.startsWith("question:") ? claims.assetId.slice(9) : "";
  if (!QUESTION_HLS_ID_RE.test(id)) return res.sendStatus(404);
  if (!isVideoElementRequest(req.get("sec-fetch-dest"))) return res.sendStatus(403);
  if (!hasPlaybackProof(req, claims)) return res.sendStatus(403);
  return sendMp4(res, id);
}));
