// DRM adapter interface for the player (stage 4.1). Default: off. No vendor is integrated.
// A vendor module would call registerDrmAdapter({ name, supports(system), options(playback) }) and the
// player would merge options(playback) into its video.js source (keySystems / EME config).
// Deterrent-grade code: the decision to enforce DRM stays on the server.

const adapters = new Map();

export const registerDrmAdapter = adapter => adapters.set(adapter.name, adapter);

/** Returns player DRM options for this playback, or null when DRM is off or the browser is unsupported. */
export const drmOptions = playback => {
  const name = playback?.drm?.provider;
  const adapter = name ? adapters.get(name) : null;
  return adapter ? adapter.options(playback) : null;
};
