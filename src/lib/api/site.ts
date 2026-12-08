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
  })
  .passthrough();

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
