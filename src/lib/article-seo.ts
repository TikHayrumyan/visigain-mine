import { APP_HOST } from "@/config/navigation";
import type { Article } from "@/lib/api/articles";

const SHARE_IMAGE = "/og.webp";
const SHARE_ALT = "Visigain: the Visibility Grade";

export function articlePath(slug: string): string {
  return `/blog/${slug}`;
}

/** The article's own address, unless the CMS sent a canonical URL. */
export function articleCanonical(slug: string, canonicalUrl: string | null): string {
  const value = canonicalUrl?.trim() ?? "";
  if (!value) return articlePath(slug);
  if (value.startsWith("/") && !value.startsWith("//")) return value;

  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.toString();
  } catch {
    return articlePath(slug);
  }

  return articlePath(slug);
}

export function articleHead(article: Article): {
  title: string;
  description: string | undefined;
  canonical: string;
  noindex: boolean;
} {
  const description = article.seoDescription || article.summary || undefined;

  return {
    title: article.seoTitle || article.title,
    description,
    canonical: articleCanonical(article.slug, article.canonicalUrl),
    noindex: article.noindex,
  };
}

function absolute(canonical: string): string {
  if (canonical.startsWith("https://") || canonical.startsWith("http://")) return canonical;
  return `${APP_HOST}${canonical}`;
}

/** Article details for the page: headline, dates, author, and the publisher name Visigain. */
export function articleJsonLd(article: Article): Record<string, unknown> {
  const head = articleHead(article);
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: head.title,
    mainEntityOfPage: absolute(head.canonical),
    image: `${APP_HOST}${SHARE_IMAGE}`,
    publisher: { "@type": "Organization", name: "Visigain" },
  };

  if (head.description) data.description = head.description;
  if (article.publishedAt) data.datePublished = article.publishedAt;
  if (article.updatedAt) data.dateModified = article.updatedAt;
  if (article.authorName) {
    const author: Record<string, string> = { "@type": "Person", name: article.authorName };
    if (article.authorUrl) author.url = article.authorUrl;
    data.author = author;
  }

  return data;
}

export const articleShareImage = {
  url: SHARE_IMAGE,
  width: 1200,
  height: 630,
  alt: SHARE_ALT,
} as const;
