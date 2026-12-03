import { blogHref, metaLine, publishedLabel, readingLabel } from "./format";

export type BlogChip = {
  name: string;
  href: string;
  active: boolean;
};

export type BlogCard = {
  slug: string;
  title: string;
  summary: string;
  eyebrow: string;
  meta: string;
  tags: readonly string[];
  featured: boolean;
};

export type BlogNoticeContent = {
  title: string;
  text: string;
  action?: { href: string; label: string };
};

export type BlogQuery = {
  cursor?: string;
  category?: string;
  tag?: string;
};

type BlogPiece = {
  slug: string;
  title: string;
  summary: string;
  category: string;
  tags: readonly string[];
  postType: string;
  publishedAt: string | null;
  readingMinutes: number | null;
};

export type BlogListData = {
  items: readonly BlogPiece[];
  nextCursor: string | null;
  categories: readonly { name: string }[];
  tags: readonly { name: string }[];
};

function filtered(query: BlogQuery): boolean {
  return Boolean(query.category || query.tag);
}

function firstPage(query: BlogQuery): string {
  return blogHref({ category: query.category, tag: query.tag });
}

/** Category and tag chips. Hidden when the catalogue has neither and the URL is not filtered. */
export function buildBlogChips(list: BlogListData, query: BlogQuery): BlogChip[] {
  if (list.categories.length === 0 && list.tags.length === 0 && !filtered(query)) return [];

  return [
    { name: "All", href: "/articles", active: !filtered(query) },
    ...list.categories.map((category) => ({
      name: category.name,
      href: blogHref({ category: category.name }),
      active: query.category === category.name,
    })),
    ...list.tags.map((tag) => ({
      name: tag.name,
      href: blogHref({ tag: tag.name }),
      active: query.tag === tag.name,
    })),
  ];
}

/** Cards for the pieces that parsed. The first card on the first page is the wide one. */
export function buildBlogCards(list: BlogListData, query: BlogQuery): BlogCard[] {
  return list.items.map((item, index) => ({
    slug: item.slug,
    title: item.title,
    summary: item.summary,
    eyebrow: item.category || item.postType,
    meta: metaLine([publishedLabel(item.publishedAt), readingLabel(item.readingMinutes)]),
    tags: item.tags,
    featured: !query.cursor && index === 0,
  }));
}

/**
 * The empty-list card. A readable list with pieces has no card.
 * The failed read is handled by the page, because its sentence comes from the wording API.
 */
export function blogNotice(list: BlogListData, query: BlogQuery): BlogNoticeContent | null {
  if (list.items.length > 0) return null;

  if (query.cursor) {
    return {
      title: "Nothing further back.",
      text: "These are the newest pieces.",
      action: { href: firstPage(query), label: "Newest" },
    };
  }

  if (filtered(query)) {
    return {
      title: "Nothing in this group yet.",
      text: "The other pieces are on the full list.",
      action: { href: "/articles", label: "All pieces" },
    };
  }

  return {
    title: "Nothing is published yet.",
    text: "When a piece is ready, it will be listed here.",
  };
}

export function olderHref(list: BlogListData, query: BlogQuery): string | null {
  return list.nextCursor ? blogHref({ ...query, cursor: list.nextCursor }) : null;
}

export function newestHref(list: BlogListData, query: BlogQuery): string | null {
  return query.cursor && list.items.length > 0 ? firstPage(query) : null;
}
