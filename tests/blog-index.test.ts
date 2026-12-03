import { describe, expect, it } from "vitest";
import {
  blogNotice,
  buildBlogCards,
  buildBlogChips,
  newestHref,
  olderHref,
  type BlogListData,
} from "@/components/blog/index-model";

const piece = {
  slug: "what-is-ai-visibility",
  title: "What is AI visibility?",
  summary: "How a business shows up in answers.",
  category: "Definitions",
  tags: ["ai-answers"],
  postType: "definition",
  publishedAt: "2026-10-20T16:00:00Z",
  readingMinutes: 4,
};

const list: BlogListData = {
  items: [piece],
  nextCursor: "page-2",
  categories: [{ name: "Definitions" }],
  tags: [{ name: "ai-answers" }],
};

describe("blog index model", () => {
  it("builds the all chip, then categories, then tags", () => {
    expect(buildBlogChips(list, {})).toEqual([
      { name: "All", href: "/articles", active: true },
      { name: "Definitions", href: "/articles?category=Definitions", active: false },
      { name: "ai-answers", href: "/articles?tag=ai-answers", active: false },
    ]);
    expect(buildBlogChips({ ...list, categories: [], tags: [] }, {})).toEqual([]);
  });

  it("marks the first piece on the first page as the wide card", () => {
    const [card] = buildBlogCards(list, {});

    expect(card?.featured).toBe(true);
    expect(card?.meta).toBe("October 20, 2026 · 4 min read");
    expect(buildBlogCards(list, { cursor: "page-2" })[0]?.featured).toBe(false);
  });

  it("chooses the empty-list card from the query", () => {
    const empty = { ...list, items: [] };

    expect(blogNotice(list, {})).toBeNull();
    expect(blogNotice(empty, {})?.title).toBe("Nothing is published yet.");
    expect(blogNotice(empty, { category: "Definitions" })?.action?.href).toBe("/articles");
    expect(blogNotice(empty, { cursor: "page-2", tag: "ai-answers" })?.action?.href).toBe("/articles?tag=ai-answers");
  });

  it("links older and newest pages without dropping the filter", () => {
    expect(olderHref(list, { category: "Definitions" })).toBe("/articles?category=Definitions&cursor=page-2");
    expect(newestHref(list, { cursor: "page-2", category: "Definitions" })).toBe("/articles?category=Definitions");
    expect(newestHref({ ...list, items: [] }, { cursor: "page-2" })).toBeNull();
  });
});
