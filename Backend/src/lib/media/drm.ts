/**
 * DRM adapter interface (stage 4.1). No vendor is integrated: the default provider is "none" and
 * question videos keep using the AES-128 HLS + signed-cookie path. A real provider (Widevine / FairPlay /
 * PlayReady through a multi-DRM service) would implement DrmProvider and be registered in `providers`.
 * Choosing the vendor is the owner's decision; see VIDEO_PROTECTION.md.
 */

export type DrmSystem = "widevine" | "fairplay" | "playready";

export interface DrmLicenseRequest {
  userId: string;
  sessionId: string;
  assetId: string;
  system: DrmSystem;
}

export interface DrmProvider {
  readonly name: string;
  readonly systems: readonly DrmSystem[];
  /** Short-lived, user- and asset-bound token the player sends to the license server. Never log it. */
  issueLicenseToken(request: DrmLicenseRequest): Promise<{ token: string; licenseUrl: string; expiresAt: number }>;
}

/** Default: DRM is off; nothing is issued. */
export const noDrm: DrmProvider = {
  name: "none",
  systems: [],
  issueLicenseToken: async () => {
    throw new Error("DRM is not enabled (VIDEO_DRM_PROVIDER=none)");
  },
};

const providers: Record<string, DrmProvider> = { none: noDrm };

/** Registers a vendor adapter (call at start-up from the vendor's module). */
export const registerDrmProvider = (provider: DrmProvider) => {
  providers[provider.name] = provider;
};

/** The configured provider; an unknown name falls back to "none" so a typo never opens or breaks playback. */
export const activeDrmProvider = (): DrmProvider => providers[(process.env.VIDEO_DRM_PROVIDER || "none").toLowerCase()] ?? noDrm;

export const drmEnabled = (): boolean => activeDrmProvider() !== noDrm;
