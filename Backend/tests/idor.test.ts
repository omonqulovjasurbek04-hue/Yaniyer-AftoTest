import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  orderFindFirst: vi.fn(),
  testFindUnique: vi.fn(),
}));
vi.mock("../src/config/database", () => ({
  prisma: {
    order: { findFirst: m.orderFindFirst },
    test: { findUnique: m.testFindUnique },
  },
}));

import { getOwnOrder } from "../src/services/order.service";
import { buildResult } from "../src/services/result.service";
import { finishTest } from "../src/services/test.service";
import { updateProfileSchema } from "../src/validators/auth";

describe("IDOR: users cannot reach each other's data", () => {
  beforeEach(() => vi.clearAllMocks());

  it("scopes order lookup to the requesting user", async () => {
    m.orderFindFirst.mockResolvedValue(null);
    await expect(getOwnOrder("userB", "order-of-A")).rejects.toMatchObject({ status: 404 });
    expect(m.orderFindFirst.mock.calls[0][0].where).toMatchObject({ id: "order-of-A", userId: "userB" });
  });

  it("refuses a result that belongs to someone else", async () => {
    m.testFindUnique.mockResolvedValue({ id: "t1", userId: "userA", finishedAt: new Date() });
    await expect(buildResult("t1", "userB")).rejects.toMatchObject({ status: 403 });
  });

  it("refuses to finish someone else's test", async () => {
    m.testFindUnique.mockResolvedValue({ id: "t1", userId: "userA", finishedAt: null });
    await expect(finishTest("t1", "userB", {} as never)).rejects.toMatchObject({ status: 403 });
  });
});

describe("mass assignment on profile update", () => {
  it("drops role, status, price and tokenVersion sent by the client", () => {
    const parsed = updateProfileSchema.parse({
      name: "Valid Name",
      role: "SUPERADMIN",
      isActive: true,
      tokenVersion: 99,
      passwordHash: "x",
      totpEnabledAt: new Date().toISOString(),
    });
    expect(Object.keys(parsed)).toEqual(["name"]);
  });
});
