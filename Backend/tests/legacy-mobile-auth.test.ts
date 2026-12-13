import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

describe("legacy Apps Script authentication hardening", () => {
  const script = fs.readFileSync(
    path.resolve(__dirname, "../../Mobile/apps-script/Code.gs"),
    "utf8"
  );

  it("stores and migrates password values as hashes instead of plaintext assignments", () => {
    expect(script).toContain("function passwordHash(password)");
    expect(script).toContain("function migratePlaintextPasswordsToHash()");
    expect(script).toContain("row[C['Parol']] = passwordHash(pass)");
    expect(script).toContain("passwordHash(String(it.password || ''))");
    expect(script).toContain("passwordHash(String(req.password || ''))");
  });

  it("limits login attempts and compares the admin key in constant time", () => {
    expect(script).toContain("LOGIN_LIMIT = 10");
    expect(script).toContain("function loginAllowed(login)");
    expect(script).toContain("function constantTimeEqual(a, b)");
  });
});
