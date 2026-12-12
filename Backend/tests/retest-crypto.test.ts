import jwt from "jsonwebtoken";
import { describe, expect, it } from "vitest";
import { env } from "../src/config/env";
import { generateToken, verifyToken, generateTwoFactorChallenge, verifyTwoFactorChallenge } from "../src/utils/jwt";
import { comparePassword, hashPassword } from "../src/utils/password";

const claims = { userId: "u", role: "USER", tv: 0, sid: "s" };

describe("bcrypt cost", () => {
  it("new hashes use cost 12 and verify; wrong password fails", async () => {
    const h = await hashPassword("Correct-Horse-1");
    expect(h).toMatch(/^\$2[aby]\$12\$/);
    expect(await comparePassword("Correct-Horse-1", h)).toBe(true);
    expect(await comparePassword("wrong", h)).toBe(false);
  });
  it("legacy cost-10 hashes still verify (no lock-out)", async () => {
    const bcrypt = (await import("bcryptjs")).default;
    const legacy = await bcrypt.hash("Old-Pass-1", 10);
    expect(await comparePassword("Old-Pass-1", legacy)).toBe(true);
  });
});

describe("JWT algorithm pin", () => {
  it("accepts HS256 only (access token)", () => {
    expect(verifyToken(generateToken(claims)).userId).toBe("u");
    for (const alg of ["HS384", "HS512"] as const) {
      expect(() => verifyToken(jwt.sign(claims, env.JWT_SECRET, { audience: "access", algorithm: alg }))).toThrow();
    }
    expect(() => verifyToken(jwt.sign(claims, "", { audience: "access", algorithm: "none" }))).toThrow();
    // alg=none hand-built token with a real-looking payload
    const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
    expect(() => verifyToken(`${b64({ alg: "none", typ: "JWT" })}.${b64({ ...claims, aud: "access" })}.`)).toThrow();
  });
  it("rejects wrong audience, wrong secret, expired", () => {
    expect(() => verifyToken(jwt.sign(claims, env.JWT_SECRET, { audience: "2fa-challenge" }))).toThrow();
    expect(() => verifyToken(jwt.sign(claims, "other-secret", { audience: "access" }))).toThrow();
    expect(() => verifyToken(jwt.sign(claims, env.JWT_SECRET, { audience: "access", expiresIn: -10 }))).toThrow();
  });
  it("2FA challenge: HS256 only and not interchangeable with access tokens", () => {
    expect(verifyTwoFactorChallenge(generateTwoFactorChallenge("u", 1))).toEqual({ userId: "u", tv: 1 });
    expect(() => verifyTwoFactorChallenge(jwt.sign({ uid: "u", tv: 1 }, env.JWT_SECRET, { audience: "2fa-challenge", algorithm: "HS512" }))).toThrow();
    expect(() => verifyToken(generateTwoFactorChallenge("u", 1))).toThrow();
    expect(() => verifyTwoFactorChallenge(generateToken(claims))).toThrow();
  });
});
