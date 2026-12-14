import { describe, expect, it } from "vitest";
import { articleCanonical, articleHead, articleJsonLd } from "@/lib/article-seo";
import type { Article } from "@/lib/api/articles";

function article(over: Partial<Article> = {}): Article {
  return {
    slug: "what-is-ai-visibility",
    title: "What is AI visibility",
    summary: "A short summary",
    category: "",
    tags: [],
    postType: "",
    publishedAt: "2026-12-01T00:00:00.000Z",
    readingMinutes: null,
    bodyMarkdown: "Body",
    updatedAt: "2026-12-08T00:00:00.000Z",
    seoTitle: null,
    seoDescription: null,
    canonicalUrl: null,
    noindex: false,
    authorName: "Ada",
    authorUrl: "https://visigain.com/about",
    ...over,
  };
}

describe("article SEO", () => {
  it("uses the article title and /blog address when the CMS fields are empty", () => {
    const head = articleHead(article());

    expect(head.title).toBe("What is AI visibility");
    expect(head.description).toBe("A short summary");
    expect(head.canonical).toBe("/blog/what-is-ai-visibility");
    expect(articleCanonical("what-is-ai-visibility", "not a url")).toBe("/blog/what-is-ai-visibility");
  });

  it("prefers the CMS title, description, and canonical URL", () => {
    const head = articleHead(
      article({
        seoTitle: "SEO title",
        seoDescription: "SEO description",
        canonicalUrl: "https://visigain.com/blog/custom",
        noindex: true,
      }),
    );

    expect(head).toMatchObject({
      title: "SEO title",
      description: "SEO description",
      canonical: "https://visigain.com/blog/custom",
      noindex: true,
    });
  });

  it("builds an Article block with Visigain as the publisher", () => {
    const data = articleJsonLd(article());

    expect(data["@type"]).toBe("Article");
    expect(data.headline).toBe("What is AI visibility");
    expect(data.datePublished).toBe("2026-12-01T00:00:00.000Z");
    expect(data.dateModified).toBe("2026-12-08T00:00:00.000Z");
    expect(data.publisher).toEqual({ "@type": "Organization", name: "Visigain" });
    expect(data.author).toEqual({ "@type": "Person", name: "Ada", url: "https://visigain.com/about" });
    expect(data.mainEntityOfPage).toBe("https://visigain.com/blog/what-is-ai-visibility");
  });
});
