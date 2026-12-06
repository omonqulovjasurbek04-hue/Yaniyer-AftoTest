import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { Router } from "express";
import { authMiddleware, AuthRequest } from "../middleware/auth.middleware";
import { asyncHandler } from "../middleware/asyncHandler";
import { env } from "../config/env";
import { signMediaToken, verifyMediaToken } from "../lib/media/signing";
import { hlsContentType, hlsFile } from "../lib/media/keys";

export const questionHlsRoutes = Router();
const idRe = /^1_(?:[1-9]|1\d|20)$/;
const hlsRoot = path.resolve(process.env.AVTOTEST_DATA_DIR || path.join(__dirname, "../../../Data"), "hls");
const videoRoot = path.resolve(process.env.AVTOTEST_DATA_DIR || path.join(__dirname, "../../../Data"), "videos");
const secret = () => env.MEDIA_SIGNING_SECRET || crypto.createHmac("sha256", env.JWT_SECRET).update("media-signing-v1").digest("hex");
const existing = async (file: string) => (await fs.stat(file).catch(() => null))?.isFile() === true;
const qualityHeights = [360, 480, 720, 1280];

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

questionHlsRoutes.get("/availability", asyncHandler(authMiddleware), asyncHandler(async (_req, res) => {
  const ids = await Promise.all(Array.from({ length: 20 }, async (_, i) => {
    const id = `1_${i + 1}`;
    return (await availableQualities(id)).length > 0 || (await existing(path.join(videoRoot, `${id}.mp4`))) ? id : null;
  }));
  res.set("Cache-Control", "private, no-store").json({ ids: ids.filter(Boolean) });
}));

questionHlsRoutes.post("/:id/access", asyncHandler(authMiddleware), asyncHandler(async (req: AuthRequest, res) => {
  const id = req.params.id;
  if (!idRe.test(id)) return res.sendStatus(404);
  const qualities = await availableQualities(id);
  const hls = qualities.length > 0;
  if (!hls && !(await existing(path.join(videoRoot, `${id}.mp4`)))) return res.sendStatus(404);
  const token = signMediaToken(secret(), { kind: "VIDEO", assetId: `question:${id}`, userId: req.user!.userId, exp: Math.floor(Date.now() / 1000) + 900 });
  const url = hls ? `/api/content/hls/play/${token}/master.m3u8` : `/api/content/hls/mp4/${token}`;
  res.set("Cache-Control", "private, no-store").json({ url, type: hls ? "hls" : "mp4", qualities });
}));

questionHlsRoutes.get("/mp4/:token", asyncHandler(async (req, res) => {
  const claims = verifyMediaToken(secret(), req.params.token);
  const id = claims?.assetId?.startsWith("question:") ? claims.assetId.slice(9) : "";
  if (!idRe.test(id)) return res.sendStatus(404);
  const absolute = path.join(videoRoot, `${id}.mp4`);
  if (!(await existing(absolute))) return res.sendStatus(404);
  res.set({ "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "cross-origin" });
  return res.type("mp4").sendFile(absolute, { acceptRanges: true });
}));

questionHlsRoutes.get("/play/:token/:file(*)", asyncHandler(async (req, res) => {
  const claims = verifyMediaToken(secret(), req.params.token);
  const id = claims?.assetId?.startsWith("question:") ? claims.assetId.slice(9) : "";
  const file = hlsFile(req.params.file);
  if (!idRe.test(id) || !file || file.endsWith("key.bin")) return res.sendStatus(404);
  const absolute = path.join(hlsRoot, id, file);
  if (!(await existing(absolute))) return res.sendStatus(404);
  res.set({ "Content-Type": hlsContentType(file), "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "cross-origin" });
  return res.sendFile(absolute);
}));
