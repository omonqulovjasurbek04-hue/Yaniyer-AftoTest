import fs from "fs";
import os from "os";
import path from "path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { generateToken } from "../src/utils/jwt";

// Concurrent video sessions: the third device cuts off the oldest one (policy B), cap = 2.
const dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), "avtotest-video-conc-"));
const userId = "66666666-6666-4666-8666-666666666666";
const bearer = (sid: string) => ({ Authorization: `Bearer ${generateToken({ userId, role: "USER", tv: 0, sid })}` });
const cookieOf = (res: request.Response) => (res.headers["set-cookie"] as unknown as string[])[0].split(";")[0];
const original = process.env.AVTOTEST_DATA_DIR;

let app: import("express").Application;
let disconnect: (() => Promise<void>) | undefined;
let audit: ReturnType<typeof vi.spyOn>;
let svc: typeof import("../src/services/videoConcurrency.service");

beforeAll(async () => {
  const dir = path.join(dataRoot, "hls", "1_1", "360p");
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(path.join(dataRoot, "web"), { recursive: true });
  fs.writeFileSync(path.join(dataRoot, "web", "settings.json"), JSON.stringify({ freeVideoTickets: [1] }));
  fs.writeFileSync(path.join(dataRoot, "hls", "1_1", "master.m3u8"), "#EXTM3U\n360p/index.m3u8\n");
  fs.writeFileSync(path.join(dir, "index.m3u8"), '#EXTM3U\n#EXT-X-KEY:METHOD=AES-128,URI="key.bin"\nseg_000.ts\n');
  fs.writeFileSync(path.join(dir, "seg_000.ts"), Buffer.from("x"));
  process.env.AVTOTEST_DATA_DIR = dataRoot;
  process.env.AVTOTEST_VIDEO_PACKAGE_ID = "pkg-video";
  const [{ default: importedApp }, { prisma }] = await Promise.all([import("../src/app"), import("../src/config/database")]);
  svc = await import("../src/services/videoConcurrency.service");
  vi.spyOn(prisma.user, "findUnique").mockResolvedValue({ id: userId, role: "USER", isActive: true, tokenVersion: 0, totpEnabledAt: null } as never);
  vi.spyOn(prisma.refreshToken, "findFirst").mockResolvedValue({ id: "s" } as never);
  vi.spyOn(prisma.enrollment, "findMany").mockResolvedValue([] as never);
  audit = vi.spyOn(prisma.auditLog, "create").mockResolvedValue({} as never);
  app = importedApp;
  disconnect = () => prisma.$disconnect();
  if (original === undefined) delete process.env.AVTOTEST_DATA_DIR;
  else process.env.AVTOTEST_DATA_DIR = original;
});

beforeEach(() => {
  svc.resetVideoConcurrency();
  audit.mockClear();
  delete process.env.VIDEO_MAX_CONCURRENT_SESSIONS;
});

afterAll(async () => {
  delete process.env.AVTOTEST_VIDEO_PACKAGE_ID;
  delete process.env.VIDEO_MAX_CONCURRENT_SESSIONS;
  await disconnect?.();
  fs.rmSync(dataRoot, { recursive: true, force: true });
});

const grant = (sid: string) => request(app).post("/api/content/hls/1_1/access").set(bearer(sid));
const playlist = (g: request.Response) => request(app).get(g.body.url).set("Cookie", cookieOf(g));

describe("concurrent video sessions (revoke oldest)", () => {
  it("lets two devices watch and cuts the oldest when a third arrives", async () => {
    const a = await grant("dev-a");
    const b = await grant("dev-b");
    expect((await playlist(a)).status).toBe(200);
    expect((await playlist(b)).status).toBe(200);
    const c = await grant("dev-c");
    expect(c.status).toBe(200); // the new device always gets in
    expect((await playlist(c)).status).toBe(200);
    expect((await playlist(b)).status).toBe(200);
    expect((await playlist(a)).status).toBe(403); // oldest was cut
    const seg = a.body.url.replace("master.m3u8", "360p/seg_000.ts");
    expect((await request(app).get(seg).set("Cookie", cookieOf(a))).status).toBe(403);
    expect(audit.mock.calls.some(([arg]) => (arg as { data: { action: string } }).data.action === "video.session_evicted")).toBe(true);
  });

  it("does not count the same device re-requesting a clip or flipping clips", async () => {
    const first = await grant("dev-a");
    const second = await grant("dev-a"); // retry on the same device
    expect((await playlist(second)).status).toBe(200);
    expect((await playlist(first)).status).toBe(403); // replaced by the retry, same device
    await grant("dev-b");
    expect((await playlist(second)).status).toBe(200); // two devices = within the cap
  });

  it("honours VIDEO_MAX_CONCURRENT_SESSIONS=1", async () => {
    process.env.VIDEO_MAX_CONCURRENT_SESSIONS = "1";
    const a = await grant("dev-a");
    const b = await grant("dev-b");
    expect((await playlist(a)).status).toBe(403);
    expect((await playlist(b)).status).toBe(200);
  });
});
