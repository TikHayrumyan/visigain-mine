import "server-only";

import { freeTools } from "./free-tools";

export const CONTACT_PERSON = "We could not confirm that you are a person. Please try once more.";

/** The Turnstile key shared by the public forms. The documented key is the fallback. */
export async function contactSiteKey(): Promise<string> {
  return (await freeTools()).siteKey;
}
