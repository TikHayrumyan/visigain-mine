/** The address sent to the crawler check. A bare host gets https. */
export function websiteAddress(value: string): string | null {
  const text = value.trim();

  if (!text || text.length > 200 || /\s/.test(text)) return null;

  const withScheme = /^https?:\/\//i.test(text) ? text : `https://${text}`;

  try {
    const url = new URL(withScheme);

    if (url.username || url.password) return null;
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".")) return null;

    return url.pathname === "/" && url.search === "" && url.hash === "" ? url.origin : url.href;
  } catch {
    return null;
  }
}
