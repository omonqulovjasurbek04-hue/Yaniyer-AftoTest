import { beforeEach, describe, expect, it, vi } from "vitest";

const { findUnique } = vi.hoisted(() => ({ findUnique: vi.fn() }));
vi.mock("../src/config/database", () => ({ prisma: { user: { findUnique } } }));

import { env } from "../src/config/env";
import { requireAdminTwoFactor } from "../src/middleware/twoFactor.middleware";

const run = async (role: string) => {
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn().mockReturnThis() };
  const next = vi.fn();
  await requireAdminTwoFactor({ user: { userId: "u1", role, sessionId: "s" } } as never, res as never, next);
  return { res, next };
};

describe("admin 2FA requirement", () => {
  beforeEach(() => {
    findUnique.mockReset();
    (env as { ADMIN_2FA_REQUIRED: boolean }).ADMIN_2FA_REQUIRED = true;
  });

  it("blocks an admin without 2FA", async () => {
    findUnique.mockResolvedValue({ totpEnabledAt: null });
    const { res, next } = await run("ADMIN");
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("blocks a manager without 2FA", async () => {
    findUnique.mockResolvedValue({ totpEnabledAt: null });
    expect((await run("MANAGER")).res.status).toHaveBeenCalledWith(403);
  });

  it("allows an admin with 2FA", async () => {
    findUnique.mockResolvedValue({ totpEnabledAt: new Date() });
    expect((await run("SUPERADMIN")).next).toHaveBeenCalledWith();
  });

  it("does not touch ordinary users or teachers", async () => {
    expect((await run("USER")).next).toHaveBeenCalledWith();
    expect((await run("TEACHER")).next).toHaveBeenCalledWith();
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("is off unless ADMIN_2FA_REQUIRED=true", async () => {
    (env as { ADMIN_2FA_REQUIRED: boolean }).ADMIN_2FA_REQUIRED = false;
    expect((await run("ADMIN")).next).toHaveBeenCalledWith();
    expect(findUnique).not.toHaveBeenCalled();
  });
});
