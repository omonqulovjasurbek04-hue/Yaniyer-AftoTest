import fs from "fs/promises";
import path from "path";
import { Request, Router } from "express";
import { authMiddleware, AuthRequest } from "../middleware/auth.middleware";
import { asyncHandler } from "../middleware/asyncHandler";
import { env } from "../config/env";
import { signMediaToken, verifyMediaToken } from "../lib/media/signing";
import { hlsContentType, hlsFile } from "../lib/media/keys";
import { QUESTION_HLS_ID_RE, deriveQuestionHlsKey, questionHlsSecret } from "../lib/media/questionHls";
import { readCookie } from "../utils/cookies";

export const questionHlsRoutes = Router();
const hlsRoot = path.resolve(process.env.AVTOTEST_DATA_DIR || path.join(__dirname, "../../../Data"), "hls");
const videoRoot = path.resolve(process.env.AVTOTEST_DATA_DIR || path.join(__dirname, "../../../Data"), "videos");
const secret = questionHlsSecret;
const existing = async (file: string) => (await fs.stat(file).catch(() => null))?.isFile() === true;
const qualityHeights = [360, 480, 720, 1280];
const COOKIE = "eavto_qv";
const cookiePath = "/api/content/hls";
const ttlSeconds = () => Math.max(300, Math.min(env.MEDIA_URL_TTL_SECONDS || 900, 900));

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
  if (!claims?.sessionId) return false;
  const fetchSite = req.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") return false;
  const cookie = readCookie(req, COOKIE);
  const proof = cookie && verifyMediaToken(secret(), cookie);
  return Boolean(proof && proof.kind === "VIDEO" && proof.assetId === "question-playback"
    && proof.userId === claims.userId && proof.sessionId === claims.sessionId);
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
  asyncHandler(async (req: AuthRequest, res) => {
    const id = req.params.id;
    if (!QUESTION_HLS_ID_RE.test(id)) return res.sendStatus(404);
    const qualities = await availableQualities(id);
    const hls = qualities.length > 0;
    if (!hls && !(await existing(path.join(videoRoot, `${id}.mp4`)))) return res.sendStatus(404);
    const ttl = ttlSeconds();
    const exp = Math.floor(Date.now() / 1000) + ttl;
    const scoped = { kind: "VIDEO" as const, userId: req.user!.userId, sessionId: req.user!.sessionId, exp };
    const token = signMediaToken(secret(), { ...scoped, assetId: `question:${id}` });
    const proof = signMediaToken(secret(), { ...scoped, assetId: "question-playback" });
    res.cookie(COOKIE, proof, {
      httpOnly: true,
      sameSite: "strict",
      secure: env.NODE_ENV === "production",
      path: cookiePath,
      maxAge: ttl * 1000,
    });
    res.set("Cache-Control", "private, no-store").json({
      url: hls ? `/api/content/hls/play/${token}/master.m3u8` : `/api/content/hls/mp4/${token}`,
      type: hls ? "hls" : "mp4",
      qualities,
    });
  })
);

questionHlsRoutes.get(
  "/play/:token/:file(*)",
  asyncHandler(async (req, res) => {
    const claims = verifyMediaToken(secret(), req.params.token);
    if (!claims || claims.kind !== "VIDEO") return res.sendStatus(404);

    const id = claims.assetId.startsWith("question:") ? claims.assetId.slice("question:".length) : "";
    const file = hlsFile(req.params.file);
    if (!QUESTION_HLS_ID_RE.test(id) || !file) return res.sendStatus(404);

    if (!hasPlaybackProof(req, claims)) return res.sendStatus(403);

    res.set("Cache-Control", "private, no-store");
    res.set("X-Content-Type-Options", "nosniff");
    res.set("Cross-Origin-Resource-Policy", "same-origin");

    // AES-128 key: derived on demand, never stored with the encrypted segments.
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
  })
);

questionHlsRoutes.get("/mp4/:token", asyncHandler(async (req, res) => {
  const claims = verifyMediaToken(secret(), req.params.token);
  const id = claims?.assetId?.startsWith("question:") ? claims.assetId.slice(9) : "";
  if (!QUESTION_HLS_ID_RE.test(id)) return res.sendStatus(404);
  if (!hasPlaybackProof(req, claims)) return res.sendStatus(403);
  const absolute = path.join(videoRoot, `${id}.mp4`);
  if (!(await existing(absolute))) return res.sendStatus(404);
  res.set({ "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin" });
  return res.type("mp4").sendFile(absolute, { acceptRanges: true });
}));
