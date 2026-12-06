import "server-only";

import { headers } from "next/headers";

const DEFAULT_API_ORIGIN = "https://origin.visigain.com";

/**
 * Origin the backend allowlists for reads. A browser on localhost is refused
 * (`cross_site_refused`), so those calls name the public site. Override with
 * `VISIGAIN_SITE_ORIGIN`.
 */
const DEFAULT_SITE_ORIGIN = "https://visigain.com";

export function backendApiOrigin(): string {
  return (process.env.VISIGAIN_API_ORIGIN ?? DEFAULT_API_ORIGIN).replace(/\/$/, "");
}

export function backendSiteOrigin(): string {
  return (process.env.VISIGAIN_SITE_ORIGIN ?? DEFAULT_SITE_ORIGIN).replace(/\/$/, "");
}

function isLocalHost(host: string): boolean {
  const name = host.replace(/:\d+$/, "").toLowerCase();
  return name === "localhost" || name === "127.0.0.1" || name === "[::1]";
}

/**
 * Origin for a POST that carries a Turnstile token.
 * The API requires Origin to be the host that issued the token.
 * Localhost has no allowlisted host, so it keeps the public site.
 */
export async function visitorSiteOrigin(): Promise<string> {
  const headerList = await headers();
  const host = (headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "").split(",")[0]?.trim() ?? "";

  if (host && !isLocalHost(host)) {
    const proto = (headerList.get("x-forwarded-proto") ?? "https").split(",")[0]?.trim() || "https";
    return `${proto}://${host}`;
  }

  return backendSiteOrigin();
}
