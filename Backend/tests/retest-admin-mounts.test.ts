import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { generateToken } from "../src/utils/jwt";
import { updateProfile } from "../src/services/auth.service";
import { userRoleSchema, userStatusSchema, courseUpdateSchema } from "../src/validators/course";

const roles = ["USER", "TEACHER", "MANAGER", "ADMIN", "SUPERADMIN"] as const;
const uid = (role: string) => `00000000-0000-4000-8000-0000000000${String(roles.indexOf(role as never) + 10)}`;
const bearer = (role: string) => ({ Authorization: `Bearer ${generateToken({ userId: uid(role), role, tv: 0, sid: "fam" })}` });

let app: import("express").Application;
let disconnect: (() => Promise<void>) | undefined;
let envRef: { ADMIN_2FA_REQUIRED: boolean };
let totp: Date | null = null;
let userUpdate: ReturnType<typeof vi.spyOn>;
let userFindUnique: ReturnType<typeof vi.spyOn>;

beforeAll(async () => {
  const [{ default: importedApp }, { prisma }, { env }] = await Promise.all([
    import("../src/app"), import("../src/config/database"), import("../src/config/env"),
  ]);
  envRef = env as unknown as { ADMIN_2FA_REQUIRED: boolean };
  userFindUnique = vi.spyOn(prisma.user, "findUnique").mockImplementation((async (args: { where: { id: string } }) => {
    const role = roles.find((r) => uid(r) === args.where.id) ?? "USER";
    return { id: args.where.id, role, isActive: true, tokenVersion: 0, totpEnabledAt: totp, email: null };
  }) as never);
  vi.spyOn(prisma.refreshToken, "findFirst").mockResolvedValue({ id: "s" } as never);
  vi.spyOn(prisma.user, "findFirst").mockResolvedValue(null as never);
  userUpdate = vi.spyOn(prisma.user, "update").mockImplementation((async (a: { data: Record<string, unknown> }) => ({ id: "x", role: "USER", ...a.data })) as never);
  app = importedApp;
  disconnect = () => prisma.$disconnect();
});
afterAll(async () => {
  envRef.ADMIN_2FA_REQUIRED = false;
  await disconnect?.();
});
beforeEach(() => {
  envRef.ADMIN_2FA_REQUIRED = false;
  totp = null;
  userUpdate.mockClear();
});

describe("every /api/admin/* mount rejects anonymous callers with 401 (before the 2FA/permission layers)", () => {
  const paths = [
    "/api/admin/users", "/api/admin/catalog/packages", "/api/admin/categories", "/api/admin/audit", "/api/admin/finance/summary",
    "/api/admin/exam", "/api/admin/media", "/api/admin/cms/images", "/api/admin/cms/pages", "/api/admin/groups",
    "/api/admin/reports", "/api/admin/system", "/api/admin/statistics", "/api/admin/courses",
  ];
  it.each(paths)("%s -> 401", async (p) => {
    for (const method of ["get", "post", "put", "patch", "delete"] as const) {
      expect((await request(app)[method](p)).status, `${method} ${p}`).toBe(401);
    }
  });
  it("a forged token is 401 too", async () => {
    expect((await request(app).get("/api/admin/users").set("Authorization", "Bearer a.b.c")).status).toBe(401);
  });
  it("with 2FA required, anonymous is STILL 401 (not 403): auth runs before the 2FA gate", async () => {
    envRef.ADMIN_2FA_REQUIRED = true;
    expect((await request(app).get("/api/admin/users")).status).toBe(401);
  });
});

describe("permission layer", () => {
  it("USER and TEACHER get 403 on admin routes", async () => {
    for (const r of ["USER", "TEACHER"]) {
      expect((await request(app).get("/api/admin/catalog/packages").set(bearer(r))).status).toBe(403);
      expect((await request(app).patch(`/api/admin/users/${uid("USER")}/role`).set(bearer(r)).send({ role: "SUPERADMIN" })).status).toBe(403);
    }
  });
  it("MANAGER (admin:access) cannot change roles or catalog", async () => {
    expect((await request(app).patch(`/api/admin/users/${uid("USER")}/role`).set(bearer("MANAGER")).send({ role: "ADMIN" })).status).toBe(403);
    expect((await request(app).post("/api/admin/catalog/packages").set(bearer("MANAGER")).send({})).status).toBe(403);
  });
});

describe("ADMIN_2FA_REQUIRED mount", () => {
  it("is off by default (env.ts reads process.env === 'true')", () => {
    expect(envRef.ADMIN_2FA_REQUIRED).toBe(false);
  });
  it("blocks ADMIN/MANAGER/SUPERADMIN without 2FA on every /api/admin sub-mount (403), allows them with 2FA", async () => {
    envRef.ADMIN_2FA_REQUIRED = true;
    for (const r of ["ADMIN", "MANAGER", "SUPERADMIN"]) {
      for (const p of ["/api/admin/users", "/api/admin/catalog/packages", "/api/admin/categories", "/api/admin/audit", "/api/admin/finance/x", "/api/admin/media", "/api/admin/cms/images", "/api/admin/groups", "/api/admin/reports", "/api/admin/system"]) {
        const res = await request(app).get(p).set(bearer(r));
        expect(res.status, `${r} ${p}`).toBe(403);
        expect(JSON.stringify(res.body)).toMatch(/Two-factor/);
      }
    }
    totp = new Date();
    const ok = await request(app).get("/api/admin/catalog/packages").set(bearer("ADMIN"));
    expect(JSON.stringify(ok.body)).not.toMatch(/Two-factor/);
  });
  it("does not block the 2FA setup endpoints for an admin without 2FA (no lock-out)", async () => {
    envRef.ADMIN_2FA_REQUIRED = true;
    const status = await request(app).get("/api/auth/2fa").set(bearer("ADMIN"));
    expect(JSON.stringify(status.body)).not.toMatch(/Two-factor authentication must be enabled/);
    expect(status.status).not.toBe(403);
  });
  it("KNOWN GAP evidence: privileged non-/api/admin routes (/api/groups, /api/schedule/settings) are NOT behind the 2FA gate", async () => {
    envRef.ADMIN_2FA_REQUIRED = true;
    const res = await request(app).get("/api/groups").set(bearer("MANAGER"));
    expect(JSON.stringify(res.body)).not.toMatch(/Two-factor authentication must be enabled/);
  });
  it("authMiddleware runs on each /api/admin request more than once (mount + router.use): count user lookups", async () => {
    envRef.ADMIN_2FA_REQUIRED = false;
    userFindUnique.mockClear();
    await request(app).get("/api/admin/users").set(bearer("ADMIN"));
    // >1 means the redundant second authMiddleware pass (extra DB round trips); informational, not a vulnerability.
    expect(userFindUnique.mock.calls.length).toBeGreaterThanOrEqual(2);
  });
});

describe("mass assignment", () => {
  it("self profile update persists only whitelisted columns even if the service is handed extra keys", async () => {
    await updateProfile("u1", { name: "Valid Name", role: "SUPERADMIN", isActive: false, tokenVersion: 9, passwordHash: "x", totpEnabledAt: new Date(), price: 1 } as never);
    const data = userUpdate.mock.calls[0][0].data as Record<string, unknown>;
    expect(Object.keys(data)).toEqual(["name"]);
  });
  it("admin role/status schemas strip every extra key", () => {
    expect(Object.keys(userRoleSchema.parse({ role: "USER", reason: "r", isActive: false, passwordHash: "x", price: 1 })).sort()).toEqual(["reason", "role"]);
    expect(Object.keys(userStatusSchema.parse({ isActive: true, role: "SUPERADMIN", tokenVersion: 1 }))).toEqual(["isActive"]);
  });
  it("userRoleSchema rejects an unknown role", () => {
    expect(userRoleSchema.safeParse({ role: "ROOT" }).success).toBe(false);
  });
  it("course update schema strips unknown/system columns", () => {
    const parsed = courseUpdateSchema.parse({ title: "T", id: "x", createdAt: "x", deletedAt: "x", isAdmin: true }) as Record<string, unknown>;
    expect(Object.keys(parsed)).toEqual(["title"]);
  });
});
