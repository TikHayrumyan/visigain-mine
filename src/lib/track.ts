export const TRACK_LOCATIONS = [
  "nav",
  "hero",
  "body",
  "pricing_table",
  "faq",
  "result_page",
  "report_page",
  "sticky_bar",
  "footer",
] as const;

export type TrackLocation = (typeof TRACK_LOCATIONS)[number];

export type TrackClick = {
  id: string;
  location: TrackLocation;
  event?: "cta_click" | "forward_click";
  item?: string;
};

/** Attributes for one tracked control. Buy buttons also carry `data-track-item`. */
export function trackProps(track: TrackClick): Record<string, string> {
  return {
    "data-track-event": track.event ?? "cta_click",
    "data-track-id": track.id,
    "data-track-location": track.location,
    ...(track.item ? { "data-track-item": track.item } : {}),
  };
}

/** The current page, sent as `page_type`. */
export function pageType(path: string): string {
  if (path === "/") return "home";
  if (path.startsWith("/scan/result")) return "result";
  if (path.startsWith("/scan/waiting")) return "waiting";
  if (path === "/scan" || path.startsWith("/scan/")) return "scan";
  if (path === "/pricing" || path.startsWith("/pricing/")) return "pricing";
  if (path === "/faq" || path.startsWith("/faq/")) return "faq";
  if (path === "/about" || path.startsWith("/about/")) return "about";
  if (path === "/sample-report" || path.startsWith("/sample-report/")) return "sample_report";
  if (path === "/blog" || path.startsWith("/blog/")) return "blog";
  if (path === "/contact" || path.startsWith("/contact/")) return "contact";
  if (path.startsWith("/free-tools")) return "free_tools";

  return path.split("/").filter(Boolean)[0] ?? "home";
}

/** The link's path with the query string removed. A mail link keeps the address and drops its query. */
export function linkPath(href: string, origin: string): string {
  if (href.startsWith("mailto:")) {
    const query = href.indexOf("?");
    return query === -1 ? href : href.slice(0, query);
  }

  const url = new URL(href, origin);
  if (url.origin === origin) return url.pathname;

  url.search = "";
  url.hash = "";
  return url.toString();
}
