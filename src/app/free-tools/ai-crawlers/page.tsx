import type { Metadata } from "next";
import { Cta } from "@/components/home/cta/cta";
import { CrawlerForm } from "@/components/free-tools/crawler-form";
import { FreeToolHero } from "@/components/free-tools/hero";
import { freeTools } from "@/lib/api/free-tools";
import { placeSearchSettings } from "@/lib/api/place-search";
import { wordingEntries } from "@/lib/api/wording";
import { toolCopy } from "@/lib/free-tools/copy";

export async function generateMetadata(): Promise<Metadata> {
  const site = await wordingEntries("site");
  const copy = toolCopy(site, {});

  return {
    title: `${copy.crawlersTitle} · Visigain`,
    description: copy.crawlersLead,
    alternates: { canonical: "/free-tools/ai-crawlers" },
  };
}

/** Which AI crawlers a website lets in. */
export default async function AiCrawlersPage() {
  const [catalogue, search, site, errors] = await Promise.all([
    freeTools(),
    placeSearchSettings(),
    wordingEntries("site"),
    wordingEntries("errors"),
  ]);
  const copy = toolCopy(site, errors);

  return (
    <>
      <FreeToolHero title={copy.crawlersTitle} subtitle={copy.crawlersLead} />
      <section className="bg-bg pt-12 pb-16 lg:pt-16 lg:pb-24">
        <div className="mx-auto w-full max-w-360 px-5 lg:px-30">
          {catalogue.crawlersAvailable ? (
            <CrawlerForm siteKey={catalogue.siteKey} action={catalogue.crawlerAction} copy={copy} />
          ) : (
            <p className="max-w-200 text-body-l text-muted">{copy.unavailable}</p>
          )}
        </div>
      </section>
      <Cta search={search} />
    </>
  );
}
