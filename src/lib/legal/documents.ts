import { LEGAL_LINKS } from "@/config/navigation";

/** The public legal pages. `referrals` exists in the archive and is not one of these routes. */
export const LEGAL_SLUGS = ["privacy", "terms", "refunds", "cookies", "accessibility"] as const;

export type LegalSlug = (typeof LEGAL_SLUGS)[number];

const VERSION = /^v\d+(?:\.\d+)?$/;

export function isLegalSlug(value: string): value is LegalSlug {
  return (LEGAL_SLUGS as readonly string[]).includes(value);
}

/**
 * The `version` query selects an archive snapshot.
 * A missing query is the current document. Anything else is not a version we will request.
 */
export function legalVersionParam(value: string | string[] | undefined): string | null | "invalid" {
  if (value === undefined) return null;
  if (Array.isArray(value)) return "invalid";

  const version = value.trim();

  return VERSION.test(version) ? version : "invalid";
}

/** Footer label for the page, used when the wording key does not resolve. */
export function legalLabel(slug: LegalSlug): string {
  return LEGAL_LINKS.find((link) => link.href === `/${slug}`)?.label ?? slug;
}

export function legalHref(slug: string, version?: string | null): string {
  return version ? `/${slug}?version=${encodeURIComponent(version)}` : `/${slug}`;
}

export function versionsFor(index: readonly { version: string; slugs: readonly string[] }[], slug: string): string[] {
  return index.flatMap((item) => (item.slugs.includes(slug) && VERSION.test(item.version) ? [item.version] : []));
}

/** Drops the snapshot that is already on screen. */
export function exceptOpen(versions: readonly string[], open: string | null): string[] {
  return versions.filter((version) => version !== open);
}

/** Archive links for this page, without the snapshot that is already open. */
export function historyLinks(
  index: readonly { version: string; slugs: readonly string[] }[],
  slug: string,
  open: string | null,
): string[] {
  return exceptOpen(versionsFor(index, slug), open);
}

/** Catalogue lines for the chrome around a document. The fallbacks are the live English sentences. */
export function documentChrome(entries: Record<string, string>) {
  const line = (key: string, fallback: string) => entries[key]?.trim() || fallback;

  return {
    english: line(
      "site.legal_doc.this_page_is_shown_in_english",
      "This page is shown in English. The English version is the binding one.",
    ),
    earlier: line("site.legal.an_earlier_version", "An earlier version"),
    inForce: line("site.legal.the_version_in_force", "The version in force"),
    published: line(
      "site.legal.this_is_the_text_as_published_under_version",
      "This is the text as published under version {value}, kept for the record. The version in force is at {legal_route}.",
    ),
    version: line("site.legal.version", "{legal_titles}, version {value}"),
    description: line("site.legal_doc.for_visigain_llc", "{title} for Visigain LLC."),
  };
}
