import crypto from "crypto";

export type MediaKind = "VIDEO" | "FILE";

export interface MediaClaims {
  kind: MediaKind;
  assetId: string;
  userId: string;
  /** Optional access-session family for browser-bound playback grants. */
  sessionId?: string;
  /** Unix seconds. */
  exp: number;
  /** Why the grant was issued: a free clip or a paid video tariff (audit only; access is re-checked server-side). */
  ent?: "free" | "paid";
  /** Grant id: lets the server revoke this one grant (concurrent-session limit). */
  gid?: string;
}

const b64 = (b: Buffer | string) => Buffer.from(b).toString("base64url");

const mac = (secret: string, payload: string) => crypto.createHmac("sha256", secret).update(payload).digest("base64url");

/** Short-lived bearer token for one asset: `<payload>.<hmac>`. Cannot be reused for another asset or after exp. */
export const signMediaToken = (secret: string, claims: MediaClaims): string => {
  const payload = b64(JSON.stringify(claims));
  return `${payload}.${mac(secret, payload)}`;
};

/**
 * AES-128 key for one HLS asset, derived from the server secret and the asset's storage key instead
 * of being stored. The playlists can then be encrypted without putting the key in the bucket, the
 * database, or source control, and rotating the secret rotates every key at once.
 */
export const deriveHlsKey = (secret: string, storageKey: string): Buffer =>
  crypto.createHmac("sha256", secret).update(`hls-aes-128:${storageKey}`).digest().subarray(0, 16);

export const verifyMediaToken = (secret: string, token: string, nowSeconds: number = Math.floor(Date.now() / 1000)): MediaClaims | null => {
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;
  const expected = Buffer.from(mac(secret, payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  try {
    const c = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as MediaClaims;
    if ((c.kind !== "VIDEO" && c.kind !== "FILE") || !c.assetId || !c.userId || typeof c.exp !== "number" || (c.sessionId !== undefined && (typeof c.sessionId !== "string" || !c.sessionId))) return null;
    return c.exp > nowSeconds ? c : null;
  } catch {
    return null;
  }
};
