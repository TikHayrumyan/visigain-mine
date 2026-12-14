import { z } from "zod";

/** Remembers which notice version this browser already answered, so a new version shows the bar again. */
export const NOTICE_COOKIE = "vg_notice";

const YEAR_SECONDS = 60 * 60 * 24 * 365;

export const consentBodySchema = z.object({
  event: z.enum(["shown", "agree", "opt_out"]),
  version: z.string().trim().min(1).max(40),
});

/** The privacy-choices page tells the open banner that this browser just answered. */
export const NOTICE_CHOICE_EVENT = "vg-notice-choice";

/** The click tracker starts or stops when this browser allows or refuses analytics. */
export const ANALYTICS_CHOICE_EVENT = "vg-analytics-choice";

export function publishAnalyticsChoice(allowed: boolean): void {
  window.dispatchEvent(new CustomEvent(ANALYTICS_CHOICE_EVENT, { detail: { allowed } }));
}

export function hasNoticeChoice(value: string | undefined, version: string): boolean {
  return noticeChoice(value, version) !== null;
}

export function noticeChoice(value: string | undefined, version: string): "agree" | "opt_out" | null {
  if (value === `${version}:agree`) return "agree";
  if (value === `${version}:opt_out`) return "opt_out";

  return null;
}

export function noticeCookie(version: string, choice: "agree" | "opt_out", secure: boolean): string {
  const flags = ["Max-Age=" + YEAR_SECONDS, "Path=/", "HttpOnly", "SameSite=Lax"];

  if (secure) flags.push("Secure");

  return `${NOTICE_COOKIE}=${encodeURIComponent(`${version}:${choice}`)}; ${flags.join("; ")}`;
}
