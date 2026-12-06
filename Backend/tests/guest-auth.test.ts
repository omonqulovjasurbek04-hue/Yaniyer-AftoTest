import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  transaction: vi.fn(),
  startSession: vi.fn(),
  revokeAllSessions: vi.fn(),
}));
vi.mock("../src/config/database", () => ({ prisma: { user: { create: mocks.create }, $transaction: mocks.transaction } }));
vi.mock("../src/services/session.service", () => ({ startSession: mocks.startSession, revokeAllSessions: mocks.revokeAllSessions }));

import { createGuest, upgradeGuest, toPublicUser } from "../src/services/auth.service";

describe("guest account lifecycle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.startSession.mockResolvedValue({ accessToken: "access", refreshToken: "refresh" });
  });

  it("creates a limited USER account and starts a server session", async () => {
    const user = { id: "guest-id", role: "USER", passwordHash: null, googleId: null };
    mocks.create.mockResolvedValue(user);
    const result = await createGuest();
    expect(mocks.create).toHaveBeenCalledWith({ data: { name: "Mehmon", role: "USER" } });
    expect(result.session.accessToken).toBe("access");
    expect(toPublicUser(user as never).guest).toBe(true);
  });

  it("upgrades only a guest and revokes its old sessions", async () => {
    const current = { id: "guest-id", role: "USER", passwordHash: null, googleId: null };
    const updated = { ...current, nickname: "newguest", passwordHash: "hash" };
    const tx = { user: { findUnique: vi.fn().mockResolvedValue(current), update: vi.fn().mockResolvedValue(updated) } };
    mocks.transaction.mockImplementation((fn) => fn(tx));
    const result = await upgradeGuest("guest-id", { name: "Guest User", nickname: "newguest", password: "Passw0rdOK" });
    expect(tx.user.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "guest-id" }, data: expect.objectContaining({ tokenVersion: { increment: 1 } }) }));
    expect(mocks.revokeAllSessions).toHaveBeenCalledWith("guest-id", tx);
    expect(toPublicUser(result.user as never).guest).toBe(false);
    tx.user.findUnique.mockResolvedValue({ ...current, passwordHash: "existing" });
    await expect(upgradeGuest("guest-id", { name: "Guest User", nickname: "newguest", password: "Passw0rdOK" })).rejects.toMatchObject({ status: 403 });
  });
});
