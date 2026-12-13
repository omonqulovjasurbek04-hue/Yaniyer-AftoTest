import fs from "fs";
import os from "os";
import path from "path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { generateToken } from "../src/utils/jwt";

// Anomaly detection for question videos: segment bursts, key bursts and many IPs per account.
const dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), "avtotest-video-anomaly-"));
const userId = "44444444-4444-4444-8444-444444444444";
const bearer = (sid: string) => ({ Authorization: `Bearer ${generateToken({ userId, role: "USER", tv: 0, sid })}` });
const cookieOf = (res: request.Response) => (res.headers["set-cookie"] as unknown as string[])[0].split(";")[0];
const original = process.env.AVTOTEST_DATA_DIR;

let app: import("express").Application;
let disconnect: (() => Promise<void>) | undefined;
let audit: ReturnType<typeof vi.spyOn>;
let revoke: ReturnType<typeof vi.spyOn>;
let svc: typeof import("../src/services/videoAnomaly.service");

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
  process.env.VIDEO_ANOMALY_SEGMENTS_PER_MIN = "5";
  process.env.VIDEO_ANOMALY_KEYS_PER_10MIN = "3";
  process.env.VIDEO_ANOMALY_IPS_PER_10MIN = "2";
  const [{ default: importedApp }, { prisma }] = await Promise.all([import("../src/app"), import("../src/config/database")]);
  svc = await import("../src/services/videoAnomaly.service");
  vi.spyOn(prisma.user, "findUnique").mockResolvedValue({ id: userId, role: "USER", isActive: true, tokenVersion: 0, totpEnabledAt: null } as never);
  vi.spyOn(prisma.refreshToken, "findFirst").mockResolvedValue({ id: "s" } as never);
  revoke = vi.spyOn(prisma.refreshToken, "updateMany").mockResolvedValue({ count: 1 } as never);
  vi.spyOn(prisma.enrollment, "findMany").mockResolvedValue([] as never);
  audit = vi.spyOn(prisma.auditLog, "create").mockResolvedValue({} as never);
  app = importedApp;
  disconnect = () => prisma.$disconnect();
  if (original === undefined) delete process.env.AVTOTEST_DATA_DIR;
  else process.env.AVTOTEST_DATA_DIR = original;
});

beforeEach(() => {
  svc.resetVideoAnomalyState();
  audit.mockClear();
  revoke.mockClear();
  delete process.env.VIDEO_ANOMALY_ACTION;
});

afterAll(async () => {
  for (const k of ["AVTOTEST_VIDEO_PACKAGE_ID", "VIDEO_ANOMALY_SEGMENTS_PER_MIN", "VIDEO_ANOMALY_KEYS_PER_10MIN", "VIDEO_ANOMALY_IPS_PER_10MIN", "VIDEO_ANOMALY_ACTION"]) delete process.env[k];
  await disconnect?.();
  fs.rmSync(dataRoot, { recursive: true, force: true });
});

const suspiciousCalls = () => audit.mock.calls.filter(([arg]) => (arg as { data: { action: string } }).data.action === "video.suspicious");

describe("question video anomaly detection", () => {
  it("revokes the session and flags the account after a segment burst", async () => {
    const grant = await request(app).post("/api/content/hls/1_1/access").set(bearer("fam-seg"));
    const seg = grant.body.url.replace("master.m3u8", "360p/seg_000.ts");
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) statuses.push((await request(app).get(seg).set("Cookie", cookieOf(grant))).status);
    expect(statuses.slice(0, 5)).toEqual([200, 200, 200, 200, 200]);
    expect(statuses[5]).toBe(403);
    expect(statuses[6]).toBe(403); // stays blocked
    expect(revoke).toHaveBeenCalledWith({ where: { familyId: "fam-seg", revokedAt: null }, data: { revokedAt: expect.any(Date) } });
    expect(suspiciousCalls()).toHaveLength(1);
    const data = (suspiciousCalls()[0][0] as { data: { entityId: string; after: Record<string, unknown> } }).data;
    expect(data.entityId).toBe(userId);
    expect(data.after).toMatchObject({ kind: "segments", count: 6, limit: 5, revoked: true });
    expect(String(data.after.ip)).toMatch(/^[0-9a-f]{10}$/); // fingerprint, never the raw IP
  });

  it("flags a key burst", async () => {
    const base = { userId, sessionId: "fam-key", assetId: "question:1_1", ip: "10.0.0.1", file: "key" as const };
    const results = [];
    for (let i = 0; i < 4; i++) results.push(await svc.recordVideoFetch(base));
    expect(results).toEqual([false, false, false, true]);
    expect(suspiciousCalls()).toHaveLength(1);
  });

  it("flags one account fetching from too many IPs", async () => {
    const base = { userId, sessionId: "fam-ip", assetId: "question:1_1", file: "playlist" as const };
    expect(await svc.recordVideoFetch({ ...base, ip: "10.0.0.1" })).toBe(false);
    expect(await svc.recordVideoFetch({ ...base, ip: "10.0.0.2" })).toBe(false);
    expect(await svc.recordVideoFetch({ ...base, ip: "10.0.0.3" })).toBe(true);
    expect((suspiciousCalls()[0][0] as { data: { after: { kind: string } } }).data.after.kind).toBe("ips");
  });

  it("only logs when VIDEO_ANOMALY_ACTION=log", async () => {
    process.env.VIDEO_ANOMALY_ACTION = "log";
    const base = { userId, sessionId: "fam-log", assetId: "question:1_1", ip: "10.0.0.1", file: "key" as const };
    const results = [];
    for (let i = 0; i < 5; i++) results.push(await svc.recordVideoFetch(base));
    expect(results.every(r => r === false)).toBe(true);
    expect(revoke).not.toHaveBeenCalled();
    expect(suspiciousCalls()).toHaveLength(1);
  });

  it("normal watching (playlist + key + a few segments) is not flagged", async () => {
    const grant = await request(app).post("/api/content/hls/1_1/access").set(bearer("fam-ok"));
    const url = grant.body.url as string;
    for (const f of ["master.m3u8", "360p/index.m3u8", "360p/key.bin", "360p/seg_000.ts", "360p/seg_000.ts"]) {
      expect((await request(app).get(url.replace("master.m3u8", f)).set("Cookie", cookieOf(grant))).status).toBe(200);
    }
    expect(suspiciousCalls()).toHaveLength(0);
  });
});
