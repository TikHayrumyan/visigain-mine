/** visigain.com keeps only noopener. Every other site keeps noreferrer as well. */
export function externalRel(href: string): "noopener" | "noreferrer noopener" {
  try {
    const host = new URL(href, "https://visigain.com").hostname.replace(/^www\./, "");
    if (host === "visigain.com" || host.endsWith(".visigain.com")) return "noopener";
  } catch {
    return "noreferrer noopener";
  }

  return "noreferrer noopener";
}
