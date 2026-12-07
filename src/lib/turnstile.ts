/** Public production site key. The documented fallback when a form endpoint does not return one. */
export const PRODUCTION_SITE_KEY = "0x4AAAAAAGIGKpR2GPqEu9hE";

/** The hidden field the Turnstile library writes. API bodies call the same string `botToken`. */
export function readBotToken(formData: FormData): string {
  return String(formData.get("cf-turnstile-response") ?? "").trim();
}
