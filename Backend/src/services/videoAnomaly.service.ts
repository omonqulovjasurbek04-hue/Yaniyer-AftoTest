import crypto from "crypto";
import { rateCounter } from "../lib/redis";
import { captureError } from "../lib/monitoring";
import { revokeFamily } from "./session.service";
import { writeAudit } from "./audit.service";

/**
 * Question-video anomaly detection (heuristic, not a barrier).
 *
 * Signals, per user:
 *  - segments: more .ts segments per minute than real-time watching could need
 *    (4 s segments = ~15/min per quality; a downloader pulls a whole clip in seconds);
 *  - keys: too many key.bin hand-outs in 10 minutes (scripted walk over every clip);
 *  - ips: the same account fetching video from too many different IPs in 10 minutes
 *    (shared account / restreaming).
 *
 * Over a threshold the sign-in session is revoked (VIDEO_ANOMALY_ACTION=revoke, the default),
 * the account is flagged with a `video.suspicious` audit entry and an alert is raised
 * (structured log + Sentry + optional VIDEO_ALERT_WEBHOOK_URL).
 *
 * Counters use Redis when REDIS_URL is set (shared by all API processes); otherwise they are
 * per process. The distinct-IP set is always per process.
 */

export type AnomalyKind = "segments" | "keys" | "ips";
export type FileKind = "segment" | "key" | "playlist";

const num = (name: string, fallback: number) => {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

export const anomalyConfig = () => ({
  enabled: process.env.VIDEO_ANOMALY_ENABLED !== "false",
  revoke: (process.env.VIDEO_ANOMALY_ACTION ?? "revoke") !== "log",
  segmentsPerMinute: num("VIDEO_ANOMALY_SEGMENTS_PER_MIN", 120),
  keysPer10Min: num("VIDEO_ANOMALY_KEYS_PER_10MIN", 60),
  ipsPer10Min: num("VIDEO_ANOMALY_IPS_PER_10MIN", 3),
  webhook: process.env.VIDEO_ALERT_WEBHOOK_URL || "",
});

const MINUTE = 60_000;
const TEN_MIN = 10 * MINUTE;

// In-process fallbacks.
const localCounts = new Map<string, { hits: number; resetAt: number }>();
const recentIps = new Map<string, Map<string, number>>();
// Sessions already flagged: segments are refused without a DB round-trip until the grant cookie expires.
const blockedSessions = new Map<string, number>();
// Alert de-duplication: one alert per session per 10 minutes.
const lastFlag = new Map<string, number>();

const localHit = (key: string, windowMs: number): number => {
  const now = Date.now();
  const entry = localCounts.get(key);
  if (!entry || entry.resetAt <= now) {
    localCounts.set(key, { hits: 1, resetAt: now + windowMs });
    if (localCounts.size > 5000) for (const [k, v] of localCounts) if (v.resetAt <= now) localCounts.delete(k);
    return 1;
  }
  entry.hits += 1;
  return entry.hits;
};

const hit = async (key: string, windowMs: number): Promise<number> => {
  const redis = rateCounter();
  if (redis) {
    try {
      return (await redis.hit(`va:${key}`, windowMs))[0];
    } catch {
      // Redis down: fall back to this process rather than failing playback.
    }
  }
  return localHit(key, windowMs);
};

const distinctIps = (userId: string, ip: string): number => {
  const now = Date.now();
  const seen = recentIps.get(userId) ?? new Map<string, number>();
  seen.set(ip, now);
  for (const [addr, at] of seen) if (now - at > TEN_MIN) seen.delete(addr);
  recentIps.set(userId, seen);
  if (recentIps.size > 5000) for (const [u, m] of recentIps) if ([...m.values()].every(at => now - at > TEN_MIN)) recentIps.delete(u);
  return seen.size;
};

/** IPs are personal data: the audit log keeps a short one-way fingerprint only. */
const ipTag = (ip: string) => crypto.createHash("sha256").update(ip).digest("hex").slice(0, 10);

export const isSessionBlocked = (sessionId: string | undefined): boolean => {
  if (!sessionId) return false;
  const until = blockedSessions.get(sessionId);
  if (!until) return false;
  if (until <= Date.now()) {
    blockedSessions.delete(sessionId);
    return false;
  }
  return true;
};

const alert = async (payload: Record<string, unknown>, webhook: string) => {
  console.error(JSON.stringify({ event: "question_video.suspicious", ...payload }));
  captureError(new Error(`question_video.suspicious:${String(payload.kind)}`), { userId: String(payload.userId) });
  if (!webhook) return;
  await fetch(webhook, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event: "question_video.suspicious", ...payload }),
    signal: AbortSignal.timeout(3000),
  }).catch(() => undefined);
};

const flag = async (input: { userId: string; sessionId: string; assetId: string; ip: string; kind: AnomalyKind; count: number; limit: number }) => {
  const cfg = anomalyConfig();
  const now = Date.now();
  const firstTime = !isSessionBlocked(input.sessionId) && (lastFlag.get(input.sessionId) ?? 0) + 10 * MINUTE <= now;
  lastFlag.set(input.sessionId, now);
  if (lastFlag.size > 5000) for (const [s, at] of lastFlag) if (at + 10 * MINUTE <= now) lastFlag.delete(s);
  if (cfg.revoke) {
    blockedSessions.set(input.sessionId, Date.now() + 15 * MINUTE);
    if (blockedSessions.size > 5000) for (const [s, until] of blockedSessions) if (until <= Date.now()) blockedSessions.delete(s);
  }
  if (!firstTime) return;
  const details = { kind: input.kind, count: input.count, limit: input.limit, assetId: input.assetId, ip: ipTag(input.ip), revoked: cfg.revoke };
  if (cfg.revoke) await revokeFamily(input.sessionId).catch(() => undefined);
  await writeAudit({
    actorId: input.userId,
    action: "video.suspicious",
    entity: "User",
    entityId: input.userId,
    after: details,
    reason: `question video anomaly: ${input.kind} ${input.count}>${input.limit}`,
  }).catch(() => undefined);
  await alert({ userId: input.userId, ...details }, cfg.webhook);
};

/**
 * Records one HLS file fetch. Returns true when the request must be refused
 * (the session was flagged now or earlier and the action is "revoke").
 */
export const recordVideoFetch = async (input: { userId: string; sessionId?: string; assetId: string; ip: string; file: FileKind }): Promise<boolean> => {
  const cfg = anomalyConfig();
  if (!cfg.enabled || !input.sessionId) return false;
  if (isSessionBlocked(input.sessionId)) return true;

  const base = { userId: input.userId, sessionId: input.sessionId, assetId: input.assetId, ip: input.ip };
  let found: { kind: AnomalyKind; count: number; limit: number } | null = null;

  const ips = distinctIps(input.userId, input.ip);
  if (ips > cfg.ipsPer10Min) found = { kind: "ips", count: ips, limit: cfg.ipsPer10Min };

  if (!found && input.file === "segment") {
    const count = await hit(`seg:${input.userId}`, MINUTE);
    if (count > cfg.segmentsPerMinute) found = { kind: "segments", count, limit: cfg.segmentsPerMinute };
  }
  if (!found && input.file === "key") {
    const count = await hit(`key:${input.userId}`, TEN_MIN);
    if (count > cfg.keysPer10Min) found = { kind: "keys", count, limit: cfg.keysPer10Min };
  }
  if (!found) return false;

  await flag({ ...base, ...found });
  return cfg.revoke;
};

/** Test helper. */
export const resetVideoAnomalyState = () => {
  localCounts.clear();
  recentIps.clear();
  blockedSessions.clear();
  lastFlag.clear();
};
