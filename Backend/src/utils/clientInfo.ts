import { Request } from "express";
import { env } from "../config/env";
import type { ClientInfo } from "../services/session.service";

/**
 * Client address behind Render's proxies, counted from the right of X-Forwarded-For (the left part is
 * whatever the client sent and is never trusted). Measured on production (2026-12-23):
 *  - direct to the API:        [client, cloudflare-edge (rotates per request), render-lb]  -> client = n-3
 *  - via the site's /api rewrite: [client, p, p, rewrite-egress, cloudflare-edge, render-lb] -> client = n-6
 * The rewrite hop is recognised by the repeated proxy address just left of the rewrite egress.
 * req.ip (TRUST_PROXY_HOPS) landed on the rotating Cloudflare edge, so one viewer looked like many IPs.
 * Spoofing the rewrite pattern only lets a scripted client pick its own address for heuristics that use
 * this value (video anomaly counting, device list); rate limiting still keys on req.ip.
 */
export const forwardedClientIp = (req: Request, behindRender = env.NODE_ENV === "production"): string => {
  if (!behindRender) return req.ip ?? "";
  const hops = (req.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const n = hops.length;
  if (n >= 6 && hops[n - 4] === hops[n - 5]) return hops[n - 6];
  if (n >= 3) return hops[n - 3];
  return req.ip ?? "";
};

/** Browser string and client address of a request. */
export const clientInfo = (req: Request): ClientInfo => ({ userAgent: req.get("user-agent") ?? undefined, ip: forwardedClientIp(req) });
