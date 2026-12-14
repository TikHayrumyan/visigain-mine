import type { Metadata } from "next";
import { Cta } from "@/components/home/cta/cta";
import { CrawlerForm } from "@/components/free-tools/crawler-form";
import { FreeToolHero } from "@/components/free-tools/hero";
import { FreeToolStory } from "@/components/free-tools/story";
import { CRAWLER_PAGE } from "@/content/free-tool-pages";
import { freeTools } from "@/lib/api/free-tools";
import { placeSearchSettings } from "@/lib/api/place-search";
import { wordingEntries } from "@/lib/api/wording";
import { articleShareImage } from "@/lib/article-seo";
import { toolCopy } from "@/lib/free-tools/copy";

export const metadata: Metadata = {
  title: CRAWLER_PAGE.seoTitle,
  description: CRAWLER_PAGE.description,
  alternates: { canonical: "/free-tools/ai-crawlers" },
  openGraph: {
    title: CRAWLER_PAGE.seoTitle,
    description: CRAWLER_PAGE.description,
    url: "/free-tools/ai-crawlers",
    images: [articleShareImage],
  },
};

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
      <section className="bg-bg pt-12 lg:pt-16">
        <div className="mx-auto w-full max-w-360 px-5 lg:px-30">
          {catalogue.crawlersAvailable ? (
            <CrawlerForm siteKey={catalogue.siteKey} action={catalogue.crawlerAction} copy={copy} />
          ) : (
            <p className="max-w-200 text-body-l text-muted">{copy.unavailable}</p>
          )}
        </div>
      </section>
      <FreeToolStory body={CRAWLER_PAGE.body} questions={CRAWLER_PAGE.questions} />
      <Cta search={search} />
    </>
  );
}
