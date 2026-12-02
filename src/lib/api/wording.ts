import "server-only";

import { backendApiOrigin, backendSiteOrigin } from "./backend";
import { wordingEntriesSchema } from "./categories";

const TIMEOUT_MS = 2_500;

function namespace(key: string): string {
  const name = key.split(".")[0];
  return name === "site" || name === "common" || name === "errors" ? name : "errors";
}

/** English sentences for one wording namespace. An empty record means the request failed. */
export async function wordingEntries(ns: string): Promise<Record<string, string>> {
  try {
    const response = await fetch(`${backendApiOrigin()}/api/v1/wordings?locale=en&ns=${ns}`, {
      headers: { accept: "application/json", origin: backendSiteOrigin() },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: 60 },
    });

    if (!response.ok) return {};

    const parsed = wordingEntriesSchema.safeParse(await response.json());

    return parsed.success ? parsed.data.entries : {};
  } catch {
    return {};
  }
}

export function wording(entries: Record<string, string>, key: string, fallback: string): string {
  const value = entries[key]?.trim();
  return value || fallback;
}

/** The sentence for one key. The key's first segment is its namespace. */
export async function wordingSentence(key: string, fallback: string): Promise<string> {
  const entries = await wordingEntries(namespace(key));
  return wording(entries, key, fallback);
}
