import "server-only";

import { z } from "zod";
import { backendApiOrigin, backendSiteOrigin } from "./backend";
import { versionsFor, type LegalSlug } from "@/lib/legal/documents";

const TIMEOUT_MS = 2_500;

const currentSchema = z
  .object({
    slug: z.string(),
    title: z.string().trim().min(1),
    version: z.string().trim().min(1).nullish(),
    effectiveDate: z.string().trim().min(1).nullish(),
    legalVersion: z.string().trim().min(1).nullish(),
    path: z.string().trim().min(1),
    bodyMarkdown: z.string().min(1),
  })
  .passthrough();

const archiveSchema = z
  .object({
    version: z.string().trim().min(1),
    slug: z.string(),
    title: z.string().trim().min(1),
    inForce: z.boolean(),
    bodyMarkdown: z.string().min(1),
  })
  .passthrough();

const historySchema = z
  .object({
    versions: z.array(
      z
        .object({
          version: z.string(),
          slugs: z.array(z.string()),
        })
        .passthrough(),
    ),
  })
  .passthrough();

export type LegalDocument = {
  titleKey: string;
  bodyMarkdown: string;
  /** Set when this body is an archive snapshot. */
  archiveVersion: string | null;
  inForce: boolean;
};

export type LegalLoad = { kind: "ok"; document: LegalDocument } | { kind: "missing" } | { kind: "error" };

async function readJson(path: string): Promise<{ ok: boolean; status: number; body: unknown }> {
  const response = await fetch(`${backendApiOrigin()}${path}`, {
    headers: { accept: "application/json", origin: backendSiteOrigin() },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    next: { revalidate: 60 },
  });

  if (!response.ok) return { ok: false, status: response.status, body: null };

  return { ok: true, status: response.status, body: await response.json() };
}

/**
 * The current document is `GET /legal/{slug}`.
 * A version query is `GET /legal/archive/{version}/{slug}` and is not the same bytes as the current document.
 */
export async function legalDocument(slug: LegalSlug, version: string | null): Promise<LegalLoad> {
  const path = version
    ? `/api/v1/legal/archive/${encodeURIComponent(version)}/${encodeURIComponent(slug)}`
    : `/api/v1/legal/${encodeURIComponent(slug)}`;

  try {
    const response = await readJson(path);

    if (response.status === 404) return { kind: "missing" };
    if (!response.ok) return { kind: "error" };

    if (version) {
      const parsed = archiveSchema.safeParse(response.body);

      if (!parsed.success || parsed.data.slug !== slug) return { kind: "error" };

      return {
        kind: "ok",
        document: {
          titleKey: parsed.data.title,
          bodyMarkdown: parsed.data.bodyMarkdown,
          archiveVersion: parsed.data.version,
          inForce: parsed.data.inForce,
        },
      };
    }

    const parsed = currentSchema.safeParse(response.body);

    if (!parsed.success || parsed.data.slug !== slug) return { kind: "error" };

    return {
      kind: "ok",
      document: {
        titleKey: parsed.data.title,
        bodyMarkdown: parsed.data.bodyMarkdown,
        archiveVersion: null,
        inForce: true,
      },
    };
  } catch {
    return { kind: "error" };
  }
}

/** Versions of this document kept in the archive. An unread index leaves the list off. */
export async function legalHistory(slug: LegalSlug): Promise<string[]> {
  try {
    const response = await readJson("/api/v1/legal/archive");

    if (!response.ok) return [];

    const parsed = historySchema.safeParse(response.body);

    if (!parsed.success) return [];

    return versionsFor(parsed.data.versions, slug);
  } catch {
    return [];
  }
}
