import crypto from "crypto";

/**
 * Concurrent question-video sessions per account (VIDEO_MAX_CONCURRENT_SESSIONS, default 2).
 *
 * Policy "revoke oldest": when a new sign-in session (device) asks for a playback grant and the account
 * already has the maximum number of other sessions with a live grant, the session whose latest grant is
 * oldest loses its grants. The new grant always succeeds, so a real user can always switch devices,
 * while a shared account keeps cutting the other person off.
 *
 * State is in this process only. With several API instances the cap applies per instance, and a restart
 * forgets which grants were revoked (they then live out their cookie, at most 15 minutes). It is a
 * deterrent against account sharing, not a hard barrier.
 */

type Entry = { gid: string; sessionId: string; assetId: string; at: number; exp: number };

const live = new Map<string, Map<string, Entry>>(); // userId -> `${sessionId}:${assetId}` -> grant
const revoked = new Map<string, number>(); // gid -> exp (ms), cheap lookup on every file request

export const maxConcurrentSessions = () => {
  const value = Number(process.env.VIDEO_MAX_CONCURRENT_SESSIONS);
  return Number.isInteger(value) && value >= 1 ? value : 2;
};

const sweep = (now: number) => {
  for (const [gid, exp] of revoked) if (exp <= now) revoked.delete(gid);
  for (const [userId, grants] of live) {
    for (const [key, g] of grants) if (g.exp <= now) grants.delete(key);
    if (grants.size === 0) live.delete(userId);
  }
};

/** Registers a new grant. Returns its id and the session ids that were cut off to stay within the cap. */
export const registerGrant = (userId: string, sessionId: string, assetId: string, ttlSeconds: number): { gid: string; evictedSessions: string[] } => {
  const now = Date.now();
  sweep(now);
  const gid = crypto.randomBytes(9).toString("base64url");
  const grants = live.get(userId) ?? new Map<string, Entry>();
  live.set(userId, grants);
  const key = `${sessionId}:${assetId}`;
  const previous = grants.get(key);
  if (previous) revoked.set(previous.gid, previous.exp); // a re-grant of the same clip replaces the older cookie
  grants.set(key, { gid, sessionId, assetId, at: now, exp: now + ttlSeconds * 1000 });

  const latestBySession = new Map<string, number>();
  for (const g of grants.values()) latestBySession.set(g.sessionId, Math.max(latestBySession.get(g.sessionId) ?? 0, g.at));
  const evictedSessions: string[] = [];
  const cap = maxConcurrentSessions();
  const oldestFirst = [...latestBySession].filter(([s]) => s !== sessionId).sort((a, b) => a[1] - b[1]);
  while (latestBySession.size > cap && oldestFirst.length) {
    const [victim] = oldestFirst.shift()!;
    latestBySession.delete(victim);
    evictedSessions.push(victim);
    for (const [k, g] of grants) if (g.sessionId === victim) { revoked.set(g.gid, g.exp); grants.delete(k); }
  }
  return { gid, evictedSessions };
};

/** A grant is usable unless it was revoked. Grants without an id (issued before this feature) stay usable. */
export const isGrantRevoked = (gid: string | undefined): boolean => (gid ? revoked.has(gid) : false);

export const resetVideoConcurrency = () => {
  live.clear();
  revoked.clear();
};
