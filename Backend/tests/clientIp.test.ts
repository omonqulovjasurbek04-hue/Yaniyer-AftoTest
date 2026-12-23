import { describe, expect, it } from "vitest";
import { forwardedClientIp as ip } from "../src/utils/clientInfo";
import type { Request } from "express";

// Render topology measured on production 2026-12-23: the Cloudflare edge address rotates per request.
const req = (xff: string | undefined, ip = "10.9.9.9") =>
  ({ ip, get: (h: string) => (h.toLowerCase() === "x-forwarded-for" ? xff : undefined) }) as unknown as Request;

const forwardedClientIp = (r: Request) => ip(r, true);

describe("forwardedClientIp", () => {
  it("direct to the API: client is third from the right, whatever the edge", () => {
    expect(forwardedClientIp(req("203.0.113.7, 172.70.1.1, 10.0.0.1"))).toBe("203.0.113.7");
    expect(forwardedClientIp(req("203.0.113.7, 172.70.2.2, 10.0.0.2"))).toBe("203.0.113.7");
  });

  it("via the site's /api rewrite: client is sixth from the right", () => {
    const via = (edge: string) => `203.0.113.7, 198.51.100.5, 198.51.100.5, 192.0.2.44, ${edge}, 10.0.0.1`;
    expect(forwardedClientIp(req(via("172.70.1.1")))).toBe("203.0.113.7");
    expect(forwardedClientIp(req(via("172.70.9.9")))).toBe("203.0.113.7");
  });

  it("ignores addresses the client prepends itself", () => {
    expect(forwardedClientIp(req("1.2.3.4, 203.0.113.7, 172.70.1.1, 10.0.0.1"))).toBe("203.0.113.7");
    expect(forwardedClientIp(req("1.2.3.4, 203.0.113.7, 198.51.100.5, 198.51.100.5, 192.0.2.44, 172.70.1.1, 10.0.0.1"))).toBe("203.0.113.7");
  });

  it("falls back to req.ip with a short or missing header, and outside production", () => {
    expect(forwardedClientIp(req(undefined))).toBe("10.9.9.9");
    expect(forwardedClientIp(req("172.70.1.1, 10.0.0.1"))).toBe("10.9.9.9");
    expect(ip(req("203.0.113.7, 172.70.1.1, 10.0.0.1"), false)).toBe("10.9.9.9");
  });
});
