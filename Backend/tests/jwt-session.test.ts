import { describe, expect, it } from "vitest";
import jwt from "jsonwebtoken";
import { env } from "../src/config/env";
import { generateToken, verifyToken } from "../src/utils/jwt";

describe("access JWT session binding", () => {
  it("round-trips the refresh-token family id", () => {
    const payload = { userId: "user-1", role: "USER", tv: 0, sid: "family-1" };

    expect(verifyToken(generateToken(payload))).toMatchObject(payload);
  });

  it("rejects legacy access tokens without a session family id", () => {
    const token = jwt.sign({ userId: "user-1", role: "USER", tv: 0 }, env.JWT_SECRET, {
      audience: "access",
      expiresIn: "1m",
    });

    expect(() => verifyToken(token)).toThrow("Invalid token payload");
  });
});
