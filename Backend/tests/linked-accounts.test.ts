import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import request from "supertest";

// Integration: linking and unlinking a Google account. Needs PostgreSQL.
const enabled = Boolean(process.env.TEST_DATABASE_URL);
const run = `la${Date.now()}`;
const CLIENT_ID = "link-test.apps.googleusercontent.com";

describe.skipIf(!enabled)("linked accounts", () => {
  let app: import("express").Application;
  let prisma: typeof import("../src/config/database").prisma;
  let googleClaims: Record<string, unknown> = {};

  const idToken = () =>
    ["e30", Buffer.from(JSON.stringify({ iss: "https://accounts.google.com", aud: CLIENT_ID, exp: Math.floor(Date.now() / 1000) + 600, email_verified: true, ...googleClaims })).toString("base64url"), "sig"].join(".");

  const cookieOf = (res: request.Response, name: string) =>
    (res.headers["set-cookie"] as unknown as string[] | undefined)?.find((c) => c.startsWith(`${name}=`))?.split(";")[0];

  /** A password account: its access token and refresh cookie. */
  const signUp = async (label: string) => {
    const res = await request(app).post("/api/auth/register").send({ name: "Linked user", email: `${run}-${label}@example.com`, password: "Passw0rdOK" });
    return { id: res.body.data.user.id as string, token: res.body.data.token as string, cookie: cookieOf(res, "eavto_rt")! };
  };

  /** Settings -> "Link Google": start with the session cookie, come back from Google with a code. */
  const linkGoogle = async (who: { cookie: string }, sub: string) => {
    googleClaims = { sub, email: `${sub}@gmail.com` };
    const begin = await request(app).get("/api/auth/google/start?link=1").set("Cookie", who.cookie);
    const state = new URL(begin.headers.location).searchParams.get("state")!;
    const cookies = (begin.headers["set-cookie"] as unknown as string[]).map((c) => c.split(";")[0]).join("; ");
    return request(app).get(`/api/auth/google/callback?code=abc&state=${state}`).set("Cookie", cookies);
  };

  beforeAll(async () => {
    process.env.GOOGLE_CLIENT_ID = CLIENT_ID;
    process.env.GOOGLE_CLIENT_SECRET = "test-secret";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (String(url).startsWith("https://oauth2.googleapis.com/token")) {
          return new Response(JSON.stringify({ id_token: idToken() }), { status: 200, headers: { "Content-Type": "application/json" } });
        }
        return new Response(JSON.stringify({ ok: true, result: {} }), { status: 200, headers: { "Content-Type": "application/json" } });
      })
    );
    ({ default: app } = await import("../src/app"));
    ({ prisma } = await import("../src/config/database"));
  });

  afterAll(async () => {
    vi.unstubAllGlobals();
    if (!enabled) return;
    await prisma.user.deleteMany({ where: { OR: [{ email: { startsWith: run } }, { googleId: { startsWith: run } }] } });
    await prisma.$disconnect();
  });

  it("links Google to the signed-in account and shows it on the profile", async () => {
    const me = await signUp("g");
    const res = await linkGoogle(me, `${run}-g`);
    expect(res.headers.location).toMatch(/\/settings\?google=linked$/);
    const profile = await request(app).get("/api/auth/me").set({ Authorization: `Bearer ${me.token}` });
    expect(profile.body.data).toMatchObject({ googleLinked: true });

    // Google now signs in to the same account.
    googleClaims = { sub: `${run}-g`, email: `${run}-other@gmail.com` };
    const begin = await request(app).get("/api/auth/google/start");
    const state = new URL(begin.headers.location).searchParams.get("state")!;
    const cookies = (begin.headers["set-cookie"] as unknown as string[]).map((c) => c.split(";")[0]).join("; ");
    const login = await request(app).get(`/api/auth/google/callback?code=abc&state=${state}`).set("Cookie", cookies);
    expect(cookieOf(login, "eavto_rt")).toBeTruthy();
    expect(await prisma.user.count({ where: { googleId: `${run}-g` } })).toBe(1);
  });

  it("refuses a Google account already linked to someone else, and a link without a session", async () => {
    const other = await signUp("taken");
    expect((await linkGoogle(other, `${run}-g`)).headers.location).toMatch(/\/settings\?google=taken$/);
    const anonymous = await request(app).get("/api/auth/google/start?link=1");
    expect(anonymous.headers.location).toMatch(/\/login$/);
  });

  /** "Continue with Google" from the login page (not linking). */
  const googleSignIn = async (sub: string, email: string) => {
    googleClaims = { sub, email };
    const begin = await request(app).get("/api/auth/google/start");
    const state = new URL(begin.headers.location).searchParams.get("state")!;
    const cookies = (begin.headers["set-cookie"] as unknown as string[]).map((c) => c.split(";")[0]).join("; ");
    return request(app).get(`/api/auth/google/callback?code=abc&state=${state}`).set("Cookie", cookies);
  };

  it("shows which Google account is linked", async () => {
    const me = await signUp("who");
    await linkGoogle(me, `${run}-who`);
    const profile = await request(app).get("/api/auth/me").set({ Authorization: `Bearer ${me.token}` });
    expect(profile.body.data).toMatchObject({ googleLinked: true, googleEmail: `${run}-who@gmail.com` });
  });

  it("after unlinking, Google sign-in does not re-link through the e-mail; linking again in Settings does", async () => {
    const me = await signUp("re");
    const email = `${run}-re@example.com`;
    await linkGoogle(me, `${run}-re`);
    await request(app).delete("/api/auth/google").set({ Authorization: `Bearer ${me.token}` }).expect(200);

    const refused = await googleSignIn(`${run}-re`, email);
    expect(refused.headers.location).toMatch(/\/login\?google=unlinked$/);
    expect((await prisma.user.findUnique({ where: { id: me.id } }))?.googleId).toBeNull();

    expect((await linkGoogle(me, `${run}-re`)).headers.location).toMatch(/google=linked$/);
    const back = await googleSignIn(`${run}-re`, email);
    expect(cookieOf(back, "eavto_rt")).toBeTruthy();
  });

  it("unlinks, but never the last way to sign in", async () => {
    const me = await signUp("u");
    await linkGoogle(me, `${run}-u`);
    const off = await request(app).delete("/api/auth/google").set({ Authorization: `Bearer ${me.token}` });
    expect(off.status).toBe(200);
    expect(off.body.data.googleLinked).toBe(false);

    // A Google-only account (no password) keeps Google.
    googleClaims = { sub: `${run}-only`, email: `${run}-only@gmail.com` };
    const begin = await request(app).get("/api/auth/google/start");
    const state = new URL(begin.headers.location).searchParams.get("state")!;
    const cookies = (begin.headers["set-cookie"] as unknown as string[]).map((c) => c.split(";")[0]).join("; ");
    const login = await request(app).get(`/api/auth/google/callback?code=abc&state=${state}`).set("Cookie", cookies);
    const refreshed = await request(app).post("/api/auth/refresh").set("X-Requested-With", "XMLHttpRequest").set("Cookie", cookieOf(login, "eavto_rt")!);
    const blocked = await request(app).delete("/api/auth/google").set({ Authorization: `Bearer ${refreshed.body.data.token}` });
    expect(blocked.status).toBe(409);
  });
});
