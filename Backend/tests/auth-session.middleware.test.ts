import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Response } from "express";

const mocks = vi.hoisted(() => ({
  findUser: vi.fn(),
  findActiveRefreshToken: vi.fn(),
  verifyToken: vi.fn(),
}));

vi.mock("../src/config/database", () => ({
  prisma: {
    user: { findUnique: mocks.findUser },
    refreshToken: { findFirst: mocks.findActiveRefreshToken },
  },
}));

vi.mock("../src/utils/jwt", () => ({
  verifyToken: mocks.verifyToken,
  generateToken: vi.fn(),
}));

import { AuthRequest, authMiddleware, optionalAuthMiddleware } from "../src/middleware/auth.middleware";

const payload = { userId: "user-1", role: "USER", tv: 0, sid: "family-1" };
const user = { id: payload.userId, role: payload.role, isActive: true, tokenVersion: payload.tv };

const request = (): AuthRequest => ({ headers: { authorization: "Bearer token" } }) as AuthRequest;
const response = () =>
  ({
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
  }) as unknown as Response;

describe("session-bound authentication", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.verifyToken.mockReturnValue(payload);
    mocks.findUser.mockResolvedValue(user);
    mocks.findActiveRefreshToken.mockResolvedValue({ id: "refresh-token-1" });
  });

  it("accepts an access token while its refresh-token family is active", async () => {
    const req = request();
    const res = response();
    const next = vi.fn();

    await authMiddleware(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(req.user).toEqual({ userId: payload.userId, role: payload.role, sessionId: payload.sid });
    expect(mocks.findActiveRefreshToken).toHaveBeenCalledWith({
      where: {
        userId: payload.userId,
        familyId: payload.sid,
        tokenVersion: payload.tv,
        revokedAt: null,
        usedAt: null,
        expiresAt: { gt: expect.any(Date) },
      },
      select: { id: true },
    });
  });

  it("rejects an access token after its refresh-token family is revoked", async () => {
    mocks.findActiveRefreshToken.mockResolvedValue(null);
    const res = response();
    const next = vi.fn();

    await authMiddleware(request(), res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("treats a revoked session as a guest on optional-auth routes", async () => {
    mocks.findActiveRefreshToken.mockResolvedValue(null);
    const req = request();
    const next = vi.fn();

    await optionalAuthMiddleware(req, response(), next);

    expect(next).toHaveBeenCalledOnce();
    expect(req.user).toBeUndefined();
  });
});
