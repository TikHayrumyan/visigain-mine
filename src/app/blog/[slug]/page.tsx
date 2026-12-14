import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArticleBody } from "@/components/blog/article-body";
import { ArticleHero } from "@/components/blog/article-hero";
import { BlogHero } from "@/components/blog/blog-hero";
import { BlogNoticeBlock } from "@/components/blog/blog-notice";
import { blogChipClass } from "@/components/blog/chip";
import { ARTICLE_LOAD_FAILED, blogHref, metaLine, publishedLabel, readingLabel } from "@/components/blog/format";
import { Cta } from "@/components/home/cta/cta";
import { articleHead, articleJsonLd, articleShareImage } from "@/lib/article-seo";
import { articleBySlug, articleSlug } from "@/lib/api/articles";
import { wordingSentence } from "@/lib/api/wording";

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;

  if (!articleSlug(slug)) return { title: "Blog · Visigain" };

  const result = await articleBySlug(slug);

  if (result.kind !== "ok") return { title: "Blog · Visigain", alternates: { canonical: `/blog/${slug}` } };

  const head = articleHead(result.article);

  return {
    title: head.title,
    description: head.description,
    alternates: { canonical: head.canonical },
    openGraph: {
      title: head.title,
      description: head.description,
      url: head.canonical,
      images: [articleShareImage],
    },
    ...(head.noindex ? { robots: { index: false } } : {}),
  };
}

/** One piece. The address is `/blog/{slug}`. */
export default async function BlogArticlePage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;

  if (!articleSlug(slug)) notFound();

  const result = await articleBySlug(slug);

  if (result.kind === "missing") notFound();

  if (result.kind === "error") {
    const sentence = await wordingSentence("errors.global_error.something_went_wrong_on_our_side", ARTICLE_LOAD_FAILED);

    return (
      <>
        <BlogHero />
        <BlogNoticeBlock
          title="The piece didn’t load."
          text={sentence}
          action={{ href: blogHref(), label: "Back to the blog" }}
        />
        <Cta />
      </>
    );
  }

  const article = result.article;
  const meta = metaLine([
    article.category || article.postType,
    publishedLabel(article.publishedAt),
    readingLabel(article.readingMinutes),
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd(article)).replaceAll("<", "\\u003c") }}
      />
      <ArticleHero title={article.title} meta={meta} />
      <section className="bg-bg pt-12 lg:pt-16">
        <div className="mx-auto flex w-full max-w-360 flex-col gap-10 px-5 lg:px-30">
          <ArticleBody markdown={article.bodyMarkdown} />
          {article.tags.length > 0 ? (
            <ul className="flex max-w-200 flex-wrap gap-2">
              {article.tags.map((tag) => (
                <li key={tag}>
                  <Link href={blogHref({ tag })} className={blogChipClass(false)}>
                    {tag}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>
      <Cta />
    </>
  );
}
