import "server-only";

import { z } from "zod";
import { backendFetch } from "./backend-fetch";

const TIMEOUT_MS = 2_500;

const siteSchema = z
  .object({
    contactBot: z
      .object({
        siteKey: z.string().min(1),
        action: z.string().min(1),
      })
      .optional(),
    name: z.string().trim().min(1).optional(),
    links: z
      .object({
        email: z.string().nullish(),
        social: z.array(z.unknown()).optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

export type SiteIdentity = {
  name: string;
  email: string | null;
  social: readonly string[];
};

/** Name, email and profile links for the details block. Null when /site did not answer. */
export async function siteIdentity(): Promise<SiteIdentity | null> {
  try {
    const response = await backendFetch("/api/v1/site", { signal: AbortSignal.timeout(TIMEOUT_MS) });

    if (!response.ok) return null;

    const parsed = siteSchema.safeParse(await response.json());

    if (!parsed.success) return null;

    const name = parsed.data.name?.trim() || "Visigain";
    const email = parsed.data.links?.email?.trim() || null;
    const social = (parsed.data.links?.social ?? []).flatMap((item) =>
      typeof item === "string" && item.startsWith("https://") ? [item] : [],
    );

    return { name, email, social };
  } catch {
    return null;
  }
}

/** The contact widget's key and action. Null when `/site` did not return `contactBot`. */
export async function contactBot(): Promise<{ siteKey: string; action: string } | null> {
  try {
    const response = await backendFetch("/api/v1/site", { signal: AbortSignal.timeout(TIMEOUT_MS) });

    if (!response.ok) return null;

    const parsed = siteSchema.safeParse(await response.json());

    return parsed.success ? (parsed.data.contactBot ?? null) : null;
  } catch {
    return null;
  }
}
