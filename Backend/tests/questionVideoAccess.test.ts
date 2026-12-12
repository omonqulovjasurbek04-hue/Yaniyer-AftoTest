import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { findMany } = vi.hoisted(() => ({ findMany: vi.fn() }));
vi.mock("../src/config/database", () => ({ prisma: { enrollment: { findMany } } }));

import { canWatchQuestionVideos } from "../src/services/access.service";

const user = { userId: "u1", role: "USER" };
const past = new Date(Date.now() - 86_400_000);
const future = new Date(Date.now() + 86_400_000);

describe("question video entitlement", () => {
  beforeEach(() => {
    findMany.mockReset();
    process.env.AVTOTEST_VIDEO_PACKAGE_ID = "pkg-video";
  });
  afterEach(() => {
    delete process.env.AVTOTEST_VIDEO_PACKAGE_ID;
  });

  it("denies a user without a video enrollment", async () => {
    findMany.mockResolvedValue([]);
    expect(await canWatchQuestionVideos(user)).toBe(false);
  });

  it("allows an active video enrollment and queries only that package", async () => {
    findMany.mockResolvedValue([{ status: "ACTIVE", startsAt: past, expiresAt: future }]);
    expect(await canWatchQuestionVideos(user)).toBe(true);
    expect(findMany.mock.calls[0][0].where).toMatchObject({ userId: "u1", packageId: "pkg-video" });
  });

  it("denies an expired enrollment", async () => {
    findMany.mockResolvedValue([{ status: "ACTIVE", startsAt: past, expiresAt: past }]);
    expect(await canWatchQuestionVideos(user)).toBe(false);
  });

  it("fails closed when the package id is not configured", async () => {
    delete process.env.AVTOTEST_VIDEO_PACKAGE_ID;
    findMany.mockResolvedValue([{ status: "ACTIVE", startsAt: past, expiresAt: null }]);
    expect(await canWatchQuestionVideos(user)).toBe(false);
    expect(findMany).not.toHaveBeenCalled();
  });

  it("lets staff through without an enrollment", async () => {
    expect(await canWatchQuestionVideos({ userId: "t1", role: "TEACHER" })).toBe(true);
    expect(findMany).not.toHaveBeenCalled();
  });
});

describe("mp4 fallback request origin", () => {
  it("accepts a <video> element and rejects script fetch()", async () => {
    const { isVideoElementRequest } = await import("../src/routes/questionHls.routes");
    expect(isVideoElementRequest("video")).toBe(true);
    expect(isVideoElementRequest(undefined)).toBe(true);
    expect(isVideoElementRequest("empty")).toBe(false);
    expect(isVideoElementRequest("document")).toBe(false);
  });
});
