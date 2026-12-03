import "server-only";

import { z } from "zod";
import { backendApiOrigin, backendSiteOrigin } from "./backend";

/** Public production key. The contact route does not return one of its own. */
const SITE_KEY = "0x4AAAAAAGIGKpR2GPqEu9hE";

const TIMEOUT_MS = 2_500;

const toolsSchema = z
  .object({
    bot: z.object({ siteKey: z.string().min(1) }).passthrough(),
  })
  .passthrough();

export const CONTACT_PERSON = "We could not confirm that you are a person. Please try once more.";

/** The Turnstile key shared by the public forms. The documented key is the fallback. */
export async function contactSiteKey(): Promise<string> {
  try {
    const response = await fetch(`${backendApiOrigin()}/api/v1/free-tools`, {
      headers: { accept: "application/json", origin: backendSiteOrigin() },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: 60 },
    });

    if (!response.ok) return SITE_KEY;

    const parsed = toolsSchema.safeParse(await response.json());

    return parsed.success ? parsed.data.bot.siteKey : SITE_KEY;
  } catch {
    return SITE_KEY;
  }
}
