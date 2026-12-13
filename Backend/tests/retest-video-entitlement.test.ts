import fs from "fs";
import os from "os";
import path from "path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { generateToken } from "../src/utils/jwt";

/**
 * Adversarial re-check of the question-video paywall (app-level, prisma spied, no DB).
 * Tests named "KNOWN GAP" use it.fails: they assert the SECURE behaviour and are expected to fail today,
 * so the suite stays green while the hole is documented. When the hole is fixed, it.fails turns red and must be flipped.
 */
const dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), "avtotest-retest-"));
const bytes = Buffer.from("0123456789");
const PKG = "pkg-video";
const past = new Date(Date.now() - 86_400_000);
const future = new Date(Date.now() + 86_400_000);

const roles: Record<string, string> = { stud: "USER", teach: "TEACHER" };
const idOf = (name: string) => `00000000-0000-4000-8000-00000000000${name === "stud" ? 1 : 2}`;
const bearer = (name: string) => ({
  Authorization: `Bearer ${generateToken({ userId: idOf(name), role: roles[name], tv: 0, sid: "fam" })}`,
});
const cookieOf = (res: request.Response) => (res.headers["set-cookie"] as unknown as string[])[0].split(";")[0];

let app: import("express").Application;
let disconnect: (() => Promise<void>) | undefined;
let enrollments: ReturnType<typeof vi.spyOn>;
let sessionRow: ReturnType<typeof vi.spyOn>;
const original = process.env.AVTOTEST_DATA_DIR;

beforeAll(async () => {
  fs.mkdirSync(path.join(dataRoot, "videos"), { recursive: true });
  fs.mkdirSync(path.join(dataRoot, "web"), { recursive: true });
  fs.mkdirSync(path.join(dataRoot, "hls", "1_1", "360p"), { recursive: true });
  fs.writeFileSync(path.join(dataRoot, "videos", "1_1.mp4"), bytes);
  fs.writeFileSync(path.join(dataRoot, "hls", "1_1", "master.m3u8"), "#EXTM3U\n360p/index.m3u8\n");
  fs.writeFileSync(path.join(dataRoot, "hls", "1_1", "360p", "index.m3u8"), "#EXTM3U\nseg_000.ts\n");
  fs.writeFileSync(path.join(dataRoot, "hls", "1_1", "360p", "seg_000.ts"), bytes);
  process.env.AVTOTEST_DATA_DIR = dataRoot;
  process.env.AVTOTEST_VIDEO_PACKAGE_ID = PKG;
  const [{ default: importedApp }, { prisma }] = await Promise.all([import("../src/app"), import("../src/config/database")]);
  vi.spyOn(prisma.user, "findUnique").mockImplementation((async (args: { where: { id: string } }) => {
    const name = args.where.id === idOf("teach") ? "teach" : "stud";
    return { id: args.where.id, role: roles[name], isActive: true, tokenVersion: 0, totpEnabledAt: null };
  }) as never);
  sessionRow = vi.spyOn(prisma.refreshToken, "findFirst").mockResolvedValue({ id: "s" } as never);
  enrollments = vi.spyOn(prisma.enrollment, "findMany").mockResolvedValue([] as never);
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

beforeEach(() => {
  enrollments.mockResolvedValue([] as never);
  sessionRow.mockResolvedValue({ id: "s" } as never);
});

describe("grant endpoint /api/content/hls/:id/access", () => {
  it("requires authentication (401, no entitlement query)", async () => {
    const res = await request(app).post("/api/content/hls/1_1/access");
    expect(res.status).toBe(401);
    expect(enrollments).not.toHaveBeenCalled();
  });

  it("denies a tariff-less user (403) and sets no cookie", async () => {
    const res = await request(app).post("/api/content/hls/1_1/access").set(bearer("stud"));
    expect(res.status).toBe(403);
    expect(res.headers["set-cookie"]).toBeUndefined();
  });

  it("denies when the only enrollment row is REVOKED / EXPIRED / not started / expired by date", async () => {
    for (const row of [
      { status: "REVOKED", startsAt: past, expiresAt: null },
      { status: "EXPIRED", startsAt: past, expiresAt: null },
      { status: "ACTIVE", startsAt: future, expiresAt: null },
      { status: "ACTIVE", startsAt: past, expiresAt: past },
    ]) {
      enrollments.mockResolvedValue([row] as never);
      expect((await request(app).post("/api/content/hls/1_1/access").set(bearer("stud"))).status, JSON.stringify(row)).toBe(403);
    }
  });

  it("queries the configured package only, with status ACTIVE", async () => {
    enrollments.mockResolvedValue([] as never);
    await request(app).post("/api/content/hls/1_1/access").set(bearer("stud"));
    expect(enrollments.mock.calls.at(-1)?.[0]).toMatchObject({ where: { userId: idOf("stud"), packageId: PKG, status: "ACTIVE" } });
  });

  it("grants an active tariff holder and staff", async () => {
    enrollments.mockResolvedValue([{ status: "ACTIVE", startsAt: past, expiresAt: future }] as never);
    expect((await request(app).post("/api/content/hls/1_1/access").set(bearer("stud"))).status).toBe(200);
    enrollments.mockResolvedValue([] as never);
    expect((await request(app).post("/api/content/hls/1_1/access").set(bearer("teach"))).status).toBe(200);
  });

  it("fails closed for everybody but staff when AVTOTEST_VIDEO_PACKAGE_ID is unset", async () => {
    delete process.env.AVTOTEST_VIDEO_PACKAGE_ID;
    try {
      enrollments.mockResolvedValue([{ status: "ACTIVE", startsAt: past, expiresAt: null }] as never);
      expect((await request(app).post("/api/content/hls/1_1/access").set(bearer("stud"))).status).toBe(403);
    } finally {
      process.env.AVTOTEST_VIDEO_PACKAGE_ID = PKG;
    }
  });

  it("rejects non-matching ids (path traversal / unknown clip)", async () => {
    expect((await request(app).post("/api/content/hls/..%2f..%2fetc/access").set(bearer("teach"))).status).toBe(404);
    expect((await request(app).post("/api/content/hls/9_9/access").set(bearer("teach"))).status).toBe(404);
  });
});

describe("bypass routes around the grant", () => {
  // Frontend/app uses APP.videoBase=/api/content/videos/ for localVideoIds (settings.json), and the route is gated by authMiddleware only.
  it("/api/content/videos/:id.mp4 is refused to a tariff-less user", async () => {
    const res = await request(app).get("/api/content/videos/1_1.mp4").set(bearer("stud")).buffer(true).parse((s, cb) => {
      const c: Buffer[] = [];
      s.on("data", (x: Buffer) => c.push(x));
      s.on("end", () => cb(null, Buffer.concat(c)));
    });
    expect(res.status).toBe(403);
  });

  it.fails("KNOWN GAP: /availability must not tell a tariff-less user which clips exist", async () => {
    const res = await request(app).get("/api/content/hls/availability").set(bearer("stud"));
    expect(res.status).toBe(403);
  });

  it("/availability is auth-gated (401 anonymous)", async () => {
    expect((await request(app).get("/api/content/hls/availability")).status).toBe(401);
  });

  it("legacy /play/:token needs an `eavto_qv` cookie that no code issues: a session token alone is refused", async () => {
    enrollments.mockResolvedValue([{ status: "ACTIVE", startsAt: past, expiresAt: future }] as never);
    const grant = await request(app).post("/api/content/hls/1_1/access").set(bearer("stud"));
    const token = cookieOf(grant).split("=")[1];
    expect((await request(app).get(`/api/content/hls/play/${token}/master.m3u8`)).status).toBe(403);
    expect((await request(app).get(`/api/content/hls/play/${token}/master.m3u8`).set("Cookie", `eavto_qv=${token}`)).status).toBe(403);
  });

  it("session routes without cookie, with forged cookie, or for another clip are refused", async () => {
    enrollments.mockResolvedValue([{ status: "ACTIVE", startsAt: past, expiresAt: future }] as never);
    const grant = await request(app).post("/api/content/hls/1_1/access").set(bearer("stud"));
    const url = grant.body.url as string;
    expect((await request(app).get(url)).status).toBe(403);
    expect((await request(app).get(url).set("Cookie", "eavto_qv2=garbage")).status).toBe(403);
    expect((await request(app).get(url.replace("1_1", "1_2")).set("Cookie", cookieOf(grant))).status).toBe(403);
    expect((await request(app).get(url).set("Cookie", cookieOf(grant)).set("Sec-Fetch-Site", "cross-site")).status).toBe(403);
    expect((await request(app).get(url).set("Cookie", cookieOf(grant))).status).toBe(200);
  });
});

describe("grant is re-checked on playlists and keys", () => {
  it("refuses the playlist once the tariff is revoked, even with a valid cookie", async () => {
    enrollments.mockResolvedValue([{ status: "ACTIVE", startsAt: past, expiresAt: future }] as never);
    const grant = await request(app).post("/api/content/hls/1_1/access").set(bearer("stud"));
    expect(grant.status).toBe(200);
    enrollments.mockResolvedValue([] as never);
    expect((await request(app).get(grant.body.url).set("Cookie", cookieOf(grant))).status).toBe(403);
  });

  it("refuses the playlist once the sign-in session is revoked", async () => {
    enrollments.mockResolvedValue([{ status: "ACTIVE", startsAt: past, expiresAt: future }] as never);
    const grant = await request(app).post("/api/content/hls/1_1/access").set(bearer("stud"));
    sessionRow.mockResolvedValueOnce(null as never);
    expect((await request(app).get(grant.body.url).set("Cookie", cookieOf(grant))).status).toBe(403);
  });
});

describe("rate limit on the grant endpoint", () => {
  it("is skipped under NODE_ENV=test (so the existing suite cannot prove it)", async () => {
    for (let i = 0; i < 10; i++) {
      expect((await request(app).post("/api/content/hls/1_1/access").set(bearer("teach"))).status).toBe(200);
    }
  });

  it("with the skip bypassed (NODE_ENV flipped only for the limiter), the 9th grant in a minute is 429 and 401s are not counted", async () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      expect((await request(app).post("/api/content/hls/1_1/access")).status).toBe(401);
      const codes: number[] = [];
      for (let i = 0; i < 9; i++) codes.push((await request(app).post("/api/content/hls/1_1/access").set(bearer("teach"))).status);
      expect(codes.slice(0, 8)).toEqual(Array(8).fill(200));
      expect(codes[8]).toBe(429);
    } finally {
      process.env.NODE_ENV = prev;
    }
  });
});
