import fs from "fs";
import os from "os";
import path from "path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { generateToken } from "../src/utils/jwt";

// Bilet 1 is free (settings.json freeVideoTickets: [1]); every other ticket needs the video tariff.
const dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), "avtotest-free-video-"));
const userId = "33333333-3333-4333-8333-333333333333";
const bearer = { Authorization: `Bearer ${generateToken({ userId, role: "USER", tv: 0, sid: "fam" })}` };
const cookieOf = (res: request.Response) => (res.headers["set-cookie"] as unknown as string[])[0].split(";")[0];
const original = process.env.AVTOTEST_DATA_DIR;

let app: import("express").Application;
let disconnect: (() => Promise<void>) | undefined;
let audit: ReturnType<typeof vi.spyOn>;

const writeClip = (id: string) => {
  const dir = path.join(dataRoot, "hls", id, "360p");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dataRoot, "hls", id, "master.m3u8"), "#EXTM3U\n360p/index.m3u8\n");
  fs.writeFileSync(path.join(dir, "index.m3u8"), '#EXTM3U\n#EXT-X-KEY:METHOD=AES-128,URI="key.bin"\nseg_000.ts\n');
  fs.writeFileSync(path.join(dir, "seg_000.ts"), Buffer.from("x"));
};

beforeAll(async () => {
  fs.mkdirSync(path.join(dataRoot, "web"), { recursive: true });
  fs.writeFileSync(path.join(dataRoot, "web", "settings.json"), JSON.stringify({ freeVideoTickets: [1] }));
  writeClip("1_1");
  process.env.AVTOTEST_DATA_DIR = dataRoot;
  process.env.AVTOTEST_VIDEO_PACKAGE_ID = "pkg-video";
  const [{ default: importedApp }, { prisma }] = await Promise.all([import("../src/app"), import("../src/config/database")]);
  vi.spyOn(prisma.user, "findUnique").mockResolvedValue({ id: userId, role: "USER", isActive: true, tokenVersion: 0, totpEnabledAt: null } as never);
  vi.spyOn(prisma.refreshToken, "findFirst").mockResolvedValue({ id: "s" } as never);
  vi.spyOn(prisma.enrollment, "findMany").mockResolvedValue([] as never); // no tariff at all
  audit = vi.spyOn(prisma.auditLog, "create").mockResolvedValue({} as never);
  app = importedApp;
  disconnect = () => prisma.$disconnect();
  if (original === undefined) delete process.env.AVTOTEST_DATA_DIR;
  else process.env.AVTOTEST_DATA_DIR = original;
});

afterAll(async () => {
  delete process.env.AVTOTEST_VIDEO_PACKAGE_ID;
  await disconnect?.();
  fs.rmSync(dataRoot, { recursive: true, force: true });
});

describe("free ticket videos", () => {
  it("grants a Bilet 1 clip to a user without any tariff and marks the grant as free", async () => {
    const grant = await request(app).post("/api/content/hls/1_1/access").set(bearer);
    expect(grant.status).toBe(200);
    const payload = JSON.parse(Buffer.from(decodeURIComponent(cookieOf(grant).split("=")[1]).split(".")[0], "base64url").toString());
    expect(payload.ent).toBe("free");
    expect((await request(app).get(grant.body.url).set("Cookie", cookieOf(grant))).status).toBe(200);
  });

  it("still requires a cookie for the free clip's playlist", async () => {
    expect((await request(app).get("/api/content/hls/session/play/1_1/master.m3u8")).status).toBe(403);
  });

  it("writes an audit entry for every AES key it hands out", async () => {
    audit.mockClear();
    const grant = await request(app).post("/api/content/hls/1_1/access").set(bearer);
    const key = await request(app).get(grant.body.url.replace("master.m3u8", "360p/key.bin")).set("Cookie", cookieOf(grant));
    expect(key.status).toBe(200);
    expect(key.headers["cache-control"]).toBe("private, no-store");
    expect(audit).toHaveBeenCalledTimes(1);
    expect(audit.mock.calls[0][0].data).toMatchObject({ actorId: userId, action: "question_video.key", entityId: "1_1" });
  });

  it("refuses the key to a cross-site request", async () => {
    const grant = await request(app).post("/api/content/hls/1_1/access").set(bearer);
    const key = await request(app)
      .get(grant.body.url.replace("master.m3u8", "360p/key.bin"))
      .set("Cookie", cookieOf(grant))
      .set("Sec-Fetch-Site", "cross-site");
    expect(key.status).toBe(403);
  });
});
