import "server-only";

import { z } from "zod";
import { backendFetch } from "./backend-fetch";

const TIMEOUT_MS = 2_500;

/** Slugs we will link to and request. The list example is `what-is-ai-visibility`. */
const SLUG = /^[A-Za-z0-9][A-Za-z0-9_-]{0,199}$/;

const summarySchema = z
  .object({
    slug: z.string().trim().min(1).max(200),
    title: z.string().trim().min(1),
    summary: z.string().nullish(),
    category: z.string().nullish(),
    tags: z.array(z.string()).nullish(),
    postType: z.string().nullish(),
    publishedAt: z.string().nullish(),
    readingMinutes: z.number().finite().nonnegative().nullish(),
  })
  .passthrough();

const taxonSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    count: z.number().int().nonnegative().optional(),
  })
  .passthrough();

const listSchema = z
  .object({
    items: z.array(z.unknown()),
    nextCursor: z.string().nullable().optional(),
    taxonomy: z
      .object({
        categories: z.array(z.unknown()).optional(),
        tags: z.array(z.unknown()).optional(),
      })
      .optional(),
  })
  .passthrough();

/**
 * Legal documents on this API name their markdown `bodyMarkdown`.
 * The article detail is not given its own field list, so it uses the same name.
 */
const seoSchema = z
  .object({
    title: z.string().nullish(),
    description: z.string().nullish(),
    canonicalUrl: z.string().nullish(),
    noindex: z.boolean().nullish(),
  })
  .passthrough();

const authorSchema = z
  .object({
    name: z.string().nullish(),
    url: z.string().nullish(),
  })
  .passthrough();

const articleSchema = summarySchema.extend({
  bodyMarkdown: z.string(),
  updatedAt: z.string().nullish(),
  seo: seoSchema.nullish(),
  author: authorSchema.nullish(),
});

const fieldSchema = (max: number) => z.string().trim().min(1).max(max);

export type ArticleQuery = {
  cursor?: string;
  category?: string;
  tag?: string;
};

export type ArticleSummary = {
  slug: string;
  title: string;
  summary: string;
  category: string;
  tags: readonly string[];
  postType: string;
  publishedAt: string | null;
  readingMinutes: number | null;
};

export type ArticleTaxon = {
  name: string;
  count: number;
};

export type ArticleList = {
  items: readonly ArticleSummary[];
  nextCursor: string | null;
  categories: readonly ArticleTaxon[];
  tags: readonly ArticleTaxon[];
};

export type Article = ArticleSummary & {
  bodyMarkdown: string;
  updatedAt: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalUrl: string | null;
  noindex: boolean;
  authorName: string | null;
  authorUrl: string | null;
};

export type ArticleLoad = { kind: "ok"; article: Article } | { kind: "missing" } | { kind: "error" };

export function articleSlug(value: string): string | null {
  return SLUG.test(value) ? value : null;
}

/** Drops a blank or oversized query value before it is sent. */
export function articleQuery(input: { cursor?: string; category?: string; tag?: string }): ArticleQuery {
  const cursor = fieldSchema(512).safeParse(input.cursor);
  const category = fieldSchema(80).safeParse(input.category);
  const tag = fieldSchema(80).safeParse(input.tag);

  return {
    ...(cursor.success ? { cursor: cursor.data } : {}),
    ...(category.success ? { category: category.data } : {}),
    ...(tag.success ? { tag: tag.data } : {}),
  };
}

function summaryFrom(value: z.infer<typeof summarySchema>): ArticleSummary | null {
  if (!articleSlug(value.slug)) return null;

  return {
    slug: value.slug,
    title: value.title,
    summary: value.summary?.trim() ?? "",
    category: value.category?.trim() ?? "",
    tags: (value.tags ?? []).map((tag) => tag.trim()).filter(Boolean),
    postType: value.postType?.trim() ?? "",
    publishedAt: value.publishedAt?.trim() || null,
    readingMinutes: value.readingMinutes ?? null,
  };
}

function taxa(value: unknown[] | undefined): ArticleTaxon[] {
  if (!value) return [];

  return value.flatMap((item) => {
    const parsed = taxonSchema.safeParse(item);

    if (!parsed.success) return [];

    return [{ name: parsed.data.name, count: parsed.data.count ?? 0 }];
  });
}

async function readJson(path: string): Promise<{ ok: boolean; status: number; body: unknown }> {
  const response = await backendFetch(path, { signal: AbortSignal.timeout(TIMEOUT_MS) });

  if (!response.ok) return { ok: false, status: response.status, body: null };

  return { ok: true, status: response.status, body: await response.json() };
}

function listPath(query: ArticleQuery): string {
  const params = new URLSearchParams({ limit: "20" });

  if (query.cursor) params.set("cursor", query.cursor);
  if (query.category) params.set("category", query.category);
  if (query.tag) params.set("tag", query.tag);

  return `/api/v1/articles?${params.toString()}`;
}

export type ArticleListResult = { status: "ready"; list: ArticleList } | { status: "unavailable" };

/**
 * The publication list. `unavailable` is an expected read failure: the response was not OK,
 * the body could not be read, or the request timed out. An empty `items` array is a real empty list.
 */
export async function articleList(query: ArticleQuery): Promise<ArticleListResult> {
  try {
    const response = await readJson(listPath(query));

    if (!response.ok) return { status: "unavailable" };

    const parsed = listSchema.safeParse(response.body);

    if (!parsed.success) return { status: "unavailable" };

    const items = parsed.data.items.flatMap((item) => {
      const row = summarySchema.safeParse(item);

      if (!row.success) return [];

      const summary = summaryFrom(row.data);

      return summary ? [summary] : [];
    });

    if (parsed.data.items.length > 0 && items.length === 0) return { status: "unavailable" };

    return {
      status: "ready",
      list: {
        items,
        nextCursor: parsed.data.nextCursor?.trim() || null,
        categories: taxa(parsed.data.taxonomy?.categories),
        tags: taxa(parsed.data.taxonomy?.tags),
      },
    };
  } catch {
    return { status: "unavailable" };
  }
}

function httpUrl(value: string | null | undefined): string | null {
  const text = value?.trim() ?? "";
  if (!text) return null;

  try {
    const url = new URL(text);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function articleFrom(data: z.infer<typeof articleSchema>): Article | null {
  const summary = summaryFrom(data);
  if (!summary) return null;

  return {
    ...summary,
    bodyMarkdown: data.bodyMarkdown,
    updatedAt: data.updatedAt?.trim() || null,
    seoTitle: data.seo?.title?.trim() || null,
    seoDescription: data.seo?.description?.trim() || null,
    canonicalUrl: data.seo?.canonicalUrl?.trim() || null,
    noindex: data.seo?.noindex === true,
    authorName: data.author?.name?.trim() || null,
    authorUrl: httpUrl(data.author?.url),
  };
}

/** One published piece. A 404 is missing. Any other failure is an error, including a body we cannot read. */
export async function articleBySlug(slug: string): Promise<ArticleLoad> {
  if (!articleSlug(slug)) return { kind: "missing" };

  try {
    const response = await readJson(`/api/v1/articles/${encodeURIComponent(slug)}`);

    if (response.status === 404) return { kind: "missing" };
    if (!response.ok) return { kind: "error" };

    const parsed = articleSchema.safeParse(response.body);

    if (!parsed.success) return { kind: "error" };

    const article = articleFrom(parsed.data);

    if (!article) return { kind: "error" };

    return { kind: "ok", article };
  } catch {
    return { kind: "error" };
  }
}
