import fs from "fs";
import os from "os";
import path from "path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import request from "supertest";

const dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), "avtotest-public-video-"));
const videoDir = path.join(dataRoot, "videos");
const webDir = path.join(dataRoot, "web");
const videoBytes = Buffer.from("0123456789");
const originalDataDir = process.env.AVTOTEST_DATA_DIR;
const clipIds = Array.from({ length: 20 }, (_, i) => `1_${i + 1}`);

let app: import("express").Application;
let disconnect: (() => Promise<void>) | undefined;

beforeAll(async () => {
  fs.mkdirSync(videoDir, { recursive: true });
  fs.mkdirSync(webDir, { recursive: true });
  fs.writeFileSync(path.join(videoDir, "1_1.mp4"), videoBytes);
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
  app = importedApp;
  disconnect = () => prisma.$disconnect();
  if (originalDataDir === undefined) delete process.env.AVTOTEST_DATA_DIR;
  else process.env.AVTOTEST_DATA_DIR = originalDataDir;
});

afterAll(async () => {
  await disconnect?.();
  fs.rmSync(dataRoot, { recursive: true, force: true });
});

describe("public question videos", () => {
  it("serves MP4 ranges with public CORS headers", async () => {
    const response = await request(app)
      .get("/api/content/videos/1_1.mp4")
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
    expect((await request(app).get("/api/content/videos/1_1.mov")).status).toBe(404);
    expect((await request(app).get("/api/content/videos/nested/1_1.mp4")).status).toBe(404);
  });

  it("publishes local IDs from PostgreSQL metadata in the frontend settings", async () => {
    const response = await request(app).get("/api/content/settings.json");

    expect(response.status).toBe(200);
    expect(response.body.localVideoIds).toEqual(clipIds);
  });
});
