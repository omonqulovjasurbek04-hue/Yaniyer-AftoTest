/** Removes credentials that live in URLs before logging. */
export const redactUrl = (url: string): string =>
  url
    .replace(/(\/media\/(?:stream|hls)\/)[^/?]+/g, "$1[redacted]")
    .replace(/(\/content\/hls\/play\/)[^/?]+/g, "$1[redacted]")
    .replace(/(\/content\/hls\/mp4\/)[^/?]+/g, "$1[redacted]")
    .replace(/([?&](?:token|code)=)[^&]+/gi, "$1[redacted]");
