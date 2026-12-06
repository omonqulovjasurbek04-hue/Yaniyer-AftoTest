import fs from "fs";
import os from "os";
import path from "path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { generateToken } from "../src/utils/jwt";

const dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), "avtotest-public-video-"));
const videoDir = path.join(dataRoot, "videos");
const hlsDir = path.join(dataRoot, "hls", "1_1");
const webDir = path.join(dataRoot, "web");
const videoBytes = Buffer.from("0123456789");
const originalDataDir = process.env.AVTOTEST_DATA_DIR;
const clipIds = Array.from({ length: 20 }, (_, i) => `1_${i + 1}`);

let app: import("express").Application;
let disconnect: (() => Promise<void>) | undefined;
let auth: { Authorization: string };

beforeAll(async () => {
  fs.mkdirSync(videoDir, { recursive: true });
  fs.mkdirSync(path.join(hlsDir, "360p"), { recursive: true });
  fs.writeFileSync(path.join(hlsDir, "master.m3u8"), "#EXTM3U\n360p/index.m3u8\n480p/index.m3u8\n");
  fs.writeFileSync(path.join(hlsDir, "360p", "index.m3u8"), "#EXTM3U\nseg_000.ts\n");
  fs.writeFileSync(path.join(hlsDir, "360p", "seg_000.ts"), videoBytes);
  fs.mkdirSync(webDir, { recursive: true });
  fs.writeFileSync(path.join(videoDir, "1_1.mp4"), videoBytes);
  fs.writeFileSync(path.join(videoDir, "1_2.mp4"), videoBytes);
  fs.writeFileSync(path.join(webDir, "settings.json"), JSON.stringify({ videoBase: "/api/content/videos/", videoExt: ".mp4" }));
  process.env.AVTOTEST_DATA_DIR = dataRoot;
  const [{ default: importedApp }, { prisma }] = await Promise.all([
    import("../src/app"),
    import("../src/config/database"),
  ]);
  vi.spyOn(prisma.questionVideoClip, "findMany").mockImplementation(async (args) => {
    expect(args).toEqual({ where: { isPublished: true }, select: { id: true }, orderBy: { id: "asc" } });
    return clipIds.map((id) => ({ id }));
  });
  const userId = "11111111-1111-4111-8111-111111111111";
  vi.spyOn(prisma.user, "findUnique").mockResolvedValue({ id: userId, role: "STUDENT", isActive: true, tokenVersion: 0 } as never);
  vi.spyOn(prisma.refreshToken, "findFirst").mockResolvedValue({ id: "session-1" } as never);
  auth = { Authorization: `Bearer ${generateToken({ userId, role: "STUDENT", tv: 0, sid: "test-family" })}` };
  app = importedApp;
  disconnect = () => prisma.$disconnect();
  if (originalDataDir === undefined) delete process.env.AVTOTEST_DATA_DIR;
  else process.env.AVTOTEST_DATA_DIR = originalDataDir;
});

afterAll(async () => {
  await disconnect?.();
  fs.rmSync(dataRoot, { recursive: true, force: true });
});

describe("question video delivery", () => {
  it("issues a scoped HLS URL and serves playlist and segment", async () => {
    expect((await request(app).post("/api/content/hls/1_1/access")).status).toBe(401);
    const available = await request(app).get("/api/content/hls/availability").set(auth);
    expect(available.body.ids).toEqual(["1_1", "1_2"]);
    const grant = await request(app).post("/api/content/hls/1_1/access").set(auth);
    expect(grant.status).toBe(200);
    expect(grant.body.qualities).toEqual([360]);
    const master = await request(app).get(grant.body.url);
    expect(master.status).toBe(200);
    expect(master.text).toContain("360p/index.m3u8");
    expect(master.headers["cache-control"]).toBe("private, no-store");
    const base = grant.body.url.replace(/master\.m3u8$/, "");
    expect((await request(app).get(`${base}360p/index.m3u8`)).status).toBe(200);
    expect((await request(app).get(`${base}360p/seg_000.ts`)).status).toBe(200);
    expect((await request(app).get(`${base}key.bin`)).status).toBe(404);
    expect((await request(app).get(`${base}../1_2/master.m3u8`)).status).toBe(404);
    expect((await request(app).get(grant.body.url.replace(/play\/[^/]+/, "play/invalid"))).status).toBe(404);
    fs.mkdirSync(path.join(hlsDir, "480p"));
    fs.writeFileSync(path.join(hlsDir, "480p", "index.m3u8"), "#EXTM3U\nseg_000.ts\n");
    const multiQuality = await request(app).post("/api/content/hls/1_1/access").set(auth);
    expect(multiQuality.body.qualities).toEqual([360, 480]);
    expect((await request(app).get(multiQuality.body.url.replace("master.m3u8", "480p/index.m3u8"))).status).toBe(200);
    const mp4Grant = await request(app).post("/api/content/hls/1_2/access").set(auth);
    expect(mp4Grant.body.type).toBe("mp4");
    expect(mp4Grant.body.qualities).toEqual([]);
    const mp4 = await request(app).get(mp4Grant.body.url).set("Range", "bytes=2-5");
    expect(mp4.status).toBe(206);
    expect(mp4.headers["content-range"]).toBe(`bytes 2-5/${videoBytes.length}`);
    expect(mp4.headers["cache-control"]).toBe("private, no-store");
    expect((await request(app).get(mp4Grant.body.url.replace(/mp4\/[^/]+/, "mp4/invalid"))).status).toBe(404);
  });
  it("requires a valid account before serving a clip", async () => {
    expect((await request(app).get("/api/content/videos/1_1.mp4")).status).toBe(401);
    expect((await request(app).get("/api/content/videos/1_1.mp4").set("Authorization", "Bearer forged.token")).status).toBe(401);
  });

  it("serves MP4 ranges with public CORS headers", async () => {
    const response = await request(app)
      .get("/api/content/videos/1_1.mp4")
      .set(auth)
      .set("Origin", "https://mobile.example")
      .set("Range", "bytes=2-5")
      .buffer(true)
      .parse((stream, callback) => {
        const chunks: Buffer[] = [];
        stream.on("data", (chunk: Buffer) => chunks.push(chunk));
        stream.on("end", () => callback(null, Buffer.concat(chunks)));
      });

    expect(response.status).toBe(206);
    expect(response.headers["content-type"]).toMatch(/^video\/mp4/);
    expect(response.headers["content-range"]).toBe(`bytes 2-5/${videoBytes.length}`);
    expect(response.headers["access-control-allow-origin"]).toBe("*");
    expect(response.headers["cross-origin-resource-policy"]).toBe("cross-origin");
    expect(response.body.toString()).toBe("2345");
  });

  it("does not expose non-MP4 or nested paths", async () => {
    expect((await request(app).get("/api/content/videos/1_1.mov").set(auth)).status).toBe(404);
    expect((await request(app).get("/api/content/videos/nested/1_1.mp4").set(auth)).status).toBe(404);
  });

  it("publishes local IDs from PostgreSQL metadata in the frontend settings", async () => {
    const response = await request(app).get("/api/content/settings.json");

    expect(response.status).toBe(200);
    expect(response.body.localVideoIds).toEqual(clipIds);
  });
});
