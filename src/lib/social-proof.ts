import { z } from "zod";

const text = z.string().nullable().optional();

const testimonialSchema = z
  .object({
    id: z.string().optional(),
    name: z.string(),
    role: text,
    company: text,
    city: text,
    quote: z.string(),
    resultValue: text,
    resultLabel: text,
    photoUrl: text,
  })
  .passthrough();

const ratingSchema = z
  .object({
    name: z.string(),
    score: z.union([z.number(), z.string()]),
    reviewCount: z.union([z.number(), z.string()]),
  })
  .passthrough();

export type TestimonialCard = {
  id: string;
  company: string;
  letter: string;
  quote: string;
  name: string;
  role: string;
  photo: string | null;
  metric: string | null;
  metricLabel: string | null;
  tone: "bg-chip-ok" | "bg-review-wash";
};

export type ReviewScore = {
  name: string;
  score: string;
  reviewCount: number;
};

function clean(value: string | null | undefined): string {
  return value?.trim() ?? "";
}

/** A portrait the image component can load: a local file, or the documented media host. */
function shownPhoto(value: string): string | null {
  if (value.startsWith("/images/")) return value;
  try {
    const url = new URL(value);
    const allowed = url.hostname === "visigain.com" || url.hostname === "origin.visigain.com";
    if (url.protocol === "https:" && allowed && url.pathname.startsWith("/api/v1/media/")) return value;
  } catch {
    return null;
  }
  return null;
}

function personLine(role: string, company: string, city: string): string {
  const job = role && company ? `${role} at ${company}` : role || company;
  return [job, city].filter(Boolean).join(" · ");
}

function count(value: number | string): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : 0;
}

function score(value: number | string): string {
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "0";
  return value.trim() || "0";
}

/** Cards for the existing testimonial slider. An empty list hides the block. */
export function testimonialCards(value: unknown): TestimonialCard[] {
  const parsed = z.object({ items: z.array(z.unknown()) }).passthrough().safeParse(value);
  if (!parsed.success) return [];

  const cards: TestimonialCard[] = [];
  for (const item of parsed.data.items) {
    const row = testimonialSchema.safeParse(item);
    if (!row.success) continue;
    const name = clean(row.data.name);
    const quote = clean(row.data.quote);
    if (!name || !quote) continue;
    const company = clean(row.data.company);
    const metric = clean(row.data.resultValue);
    const metricLabel = clean(row.data.resultLabel);
    const photo = shownPhoto(clean(row.data.photoUrl));
    cards.push({
      id: clean(row.data.id) || `${name}-${cards.length}`,
      company,
      letter: (company || name).charAt(0).toUpperCase(),
      quote,
      name,
      role: personLine(clean(row.data.role), company, clean(row.data.city)),
      photo,
      metric: metric || null,
      metricLabel: metricLabel || null,
      tone: cards.length % 3 === 2 ? "bg-review-wash" : "bg-chip-ok",
    });
  }
  return cards;
}

/** Scores for the four designed sources. A missing source stays at zero. */
export function reviewScores(value: unknown): ReviewScore[] {
  const parsed = z.object({ items: z.array(z.unknown()) }).passthrough().safeParse(value);
  if (!parsed.success) return [];

  const scores: ReviewScore[] = [];
  for (const item of parsed.data.items) {
    const row = ratingSchema.safeParse(item);
    if (!row.success) continue;
    const name = clean(row.data.name);
    if (!name) continue;
    scores.push({ name, score: score(row.data.score), reviewCount: count(row.data.reviewCount) });
  }
  return scores;
}
