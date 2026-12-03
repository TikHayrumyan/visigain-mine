/** Shown when the article list or a piece cannot be read. The wording key uses the same sentence. */
export const ARTICLE_LOAD_FAILED = "Something went wrong on our side. Please try again in a minute.";

const PUBLISHED = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/** The publication date, in UTC so the server and the browser print the same line. */
export function publishedLabel(iso: string | null): string | null {
  if (!iso) return null;

  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) return null;

  return PUBLISHED.format(date);
}

/** "4 min read". Under a minute is left off, because the API's zero is not a useful line. */
export function readingLabel(minutes: number | null): string | null {
  if (minutes === null || !Number.isFinite(minutes)) return null;

  const rounded = Math.round(minutes);

  if (rounded < 1) return null;

  return rounded === 1 ? "1 min read" : `${rounded} min read`;
}

export function metaLine(parts: readonly (string | null | undefined)[]): string {
  return parts.filter((part): part is string => Boolean(part?.trim())).join(" · ");
}

/** The blog index, keeping the active category, tag and page cursor. */
export function blogHref(query: { category?: string; tag?: string; cursor?: string } = {}): string {
  const params = new URLSearchParams();

  if (query.category) params.set("category", query.category);
  if (query.tag) params.set("tag", query.tag);
  if (query.cursor) params.set("cursor", query.cursor);

  const text = params.toString();

  return text ? `/articles?${text}` : "/articles";
}
