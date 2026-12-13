import { afterEach, describe, expect, it } from "vitest";
import { activeDrmProvider, drmEnabled, noDrm, registerDrmProvider } from "../src/lib/media/drm";

describe("DRM adapter (default off)", () => {
  afterEach(() => { delete process.env.VIDEO_DRM_PROVIDER; });

  it("is off by default and refuses to issue licenses", async () => {
    expect(activeDrmProvider()).toBe(noDrm);
    expect(drmEnabled()).toBe(false);
    await expect(noDrm.issueLicenseToken({ userId: "u", sessionId: "s", assetId: "a", system: "widevine" })).rejects.toThrow(/not enabled/);
  });

  it("falls back to none for an unknown provider name", () => {
    process.env.VIDEO_DRM_PROVIDER = "typo";
    expect(drmEnabled()).toBe(false);
  });

  it("uses a registered provider when configured", async () => {
    registerDrmProvider({ name: "fake", systems: ["widevine"], issueLicenseToken: async () => ({ token: "t", licenseUrl: "https://license.invalid", expiresAt: 1 }) });
    process.env.VIDEO_DRM_PROVIDER = "FAKE";
    expect(drmEnabled()).toBe(true);
    expect((await activeDrmProvider().issueLicenseToken({ userId: "u", sessionId: "s", assetId: "a", system: "widevine" })).token).toBe("t");
  });
});
