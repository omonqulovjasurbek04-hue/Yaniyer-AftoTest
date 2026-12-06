/** Removes credentials that live in URLs before logging. */
export const redactUrl = (url: string): string =>
  url
    .replace(/(\/media\/stream\/)[^/?]+/, "$1[redacted]")
    .replace(/([?&](?:token|code)=)[^&]+/gi, "$1[redacted]");
