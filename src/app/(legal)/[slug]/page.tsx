import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogNoticeBlock } from "@/components/blog/blog-notice";
import { LegalDocumentView } from "@/components/legal/legal-document-view";
import { LegalHero } from "@/components/legal/legal-hero";
import { Cta } from "@/components/home/cta/cta";
import { legalDocument, legalHistory } from "@/lib/api/legal-document";
import { wording, wordingEntries, wordingSentence } from "@/lib/api/wording";
import {
  documentChrome,
  exceptOpen,
  isLegalSlug,
  LEGAL_SLUGS,
  legalHref,
  legalLabel,
  legalVersionParam,
  type LegalSlug,
} from "@/lib/legal/documents";
import { fillSlots } from "@/lib/legal/text";

const LOAD_FAILED = "Something went wrong on our side. Please try again in a minute.";

export const dynamicParams = false;

export function generateStaticParams(): { slug: LegalSlug }[] {
  return LEGAL_SLUGS.map((slug) => ({ slug }));
}

async function load(slug: LegalSlug, version: string | null) {
  const [result, history, site, common, failure] = await Promise.all([
    legalDocument(slug, version),
    legalHistory(slug),
    wordingEntries("site"),
    wordingEntries("common"),
    wordingSentence("errors.global_error.something_went_wrong_on_our_side", LOAD_FAILED),
  ]);

  return { result, history, site, common, failure };
}

export async function generateMetadata({ params, searchParams }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const version = legalVersionParam((await searchParams).version);

  if (!isLegalSlug(slug) || version === "invalid") return {};

  const { result, site, common } = await load(slug, version);

  if (result.kind === "missing") return {};

  const fallback = legalLabel(slug);
  const chrome = documentChrome(site);
  const title = result.kind === "ok" ? wording(common, result.document.titleKey, fallback) : fallback;
  const heading =
    version && result.kind === "ok"
      ? fillSlots(chrome.version, { legal_titles: title, value: result.document.archiveVersion ?? version })
      : title;

  return {
    title: `${heading} · Visigain`,
    description: result.kind === "ok" ? fillSlots(chrome.description, { title }) : undefined,
    alternates: { canonical: legalHref(slug, version) },
  };
}

/** Privacy, terms, refunds, cookies and accessibility. A `version` query opens an archive snapshot. */
export default async function LegalPage({ params, searchParams }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const version = legalVersionParam((await searchParams).version);

  if (!isLegalSlug(slug) || version === "invalid") notFound();

  const { result, history, site, common, failure } = await load(slug, version);

  if (result.kind === "missing") notFound();

  const fallback = legalLabel(slug);
  const chrome = documentChrome(site);

  if (result.kind === "error") {
    return (
      <>
        <LegalHero title={fallback} subtitle={chrome.english} />
        <BlogNoticeBlock title={fallback} text={failure} />
        <Cta />
      </>
    );
  }

  const document = result.document;
  const title = wording(common, document.titleKey, fallback);
  const open = document.archiveVersion;
  const links = exceptOpen(history, open);

  return (
    <>
      <LegalDocumentView
        title={title}
        english={chrome.english}
        markdown={document.bodyMarkdown}
        note={
          open
            ? {
                inForce: document.inForce,
                version: open,
                path: `/${slug}`,
                published: chrome.published,
                inForceLabel: chrome.inForce,
              }
            : null
        }
        history={{
          heading: chrome.earlier,
          links: links.map((item) => ({
            href: legalHref(slug, item),
            label: fillSlots(chrome.version, { legal_titles: title, value: item }),
          })),
        }}
      />
      <Cta />
    </>
  );
}
