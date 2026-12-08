/** The hidden field the Turnstile library writes. API bodies call the same string `botToken`. */
export function readBotToken(formData: FormData): string {
  return String(formData.get("cf-turnstile-response") ?? "").trim();
}
