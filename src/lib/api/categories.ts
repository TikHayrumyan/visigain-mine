import { z } from "zod";

/** Replaces `{name}` placeholders. An unknown placeholder is left as written. */
export function fillTemplate(template: string, params: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => params[key] ?? match);
}

const categoryTypeSchema = z
  .object({
    id: z.string().min(1),
    label: z.string().min(1),
    cardId: z.string(),
    cardLabel: z.string(),
    googleCategoryCount: z.number().int().nonnegative(),
    supported: z.boolean(),
  })
  .passthrough();

const googleCategorySchema = z
  .object({
    id: z.string().min(1),
    label: z.string().min(1),
    typeId: z.string().min(1),
    typeLabel: z.string().min(1),
    supported: z.boolean(),
  })
  .passthrough();

export type CategoryTypeHit = z.infer<typeof categoryTypeSchema>;
export type GoogleCategoryHit = z.infer<typeof googleCategorySchema>;

export const categorySearchResponseSchema = z
  .object({
    query: z.string(),
    total: z.number().int().nonnegative(),
    types: z.array(categoryTypeSchema),
    googleCategories: z.array(googleCategorySchema),
  })
  .passthrough();

export type CategorySearchResponse = z.infer<typeof categorySearchResponseSchema>;

export const categorySearchQuerySchema = z.object({
  q: z.string().trim().min(2).max(80),
  limit: z.coerce.number().int().min(1).max(20),
  locale: z.literal("en"),
});

const catalogTypeSchema = z
  .object({
    id: z.string().min(1),
    label: z.string().min(1),
    cardId: z.string().min(1).optional(),
    cardLabel: z.string(),
    googleCategoryCount: z.number().int().nonnegative(),
    featured: z.boolean(),
    order: z.number().int(),
  })
  .passthrough();

export const categoryCatalogSchema = z
  .object({
    total: z.number().int().nonnegative(),
    googleCategoryTotal: z.number().int().nonnegative(),
    types: z.array(catalogTypeSchema).min(1),
    bot: z
      .object({
        siteKey: z.string().min(1),
        action: z.string().min(1),
      })
      .optional(),
  })
  .passthrough();

export type CategoryCatalog = z.infer<typeof categoryCatalogSchema>;

export const siteStatsSchema = z
  .object({
    stats: z
      .object({
        businessTypes: z.number().int().nonnegative(),
        googleCategories: z.number().int().nonnegative(),
        rounded: z.object({
          businessTypes: z.number().int().nonnegative(),
          googleCategories: z.number().int().nonnegative(),
        }),
      })
      .nullable(),
  })
  .passthrough();

export const wordingEntriesSchema = z
  .object({
    entries: z.record(z.string(), z.string()),
  })
  .passthrough();

export type WhoItsForContent = {
  heading: string;
  sub: string;
  noMatch: string;
  notify: string;
  notifyDone: string;
  seeAll: string;
  supported: string;
  /** Google-category count for the empty field. Null when the catalog did not load. */
  idleCount: string | null;
  /** Three chip rows. Null when the catalog did not load: the section shows skeletons. */
  rows: readonly [readonly string[], readonly string[], readonly string[]] | null;
  /** The four audience cards. Null when the catalog has no card ids: the page keeps its designed cards. */
  groups: readonly AudienceCard[] | null;
  bot: { siteKey: string; action: string } | null;
};

export type AudienceCard = {
  id: string;
  name: string;
  count: number;
  examples: string;
  image: string;
  width: number;
  height: number;
};

export type WaitlistState =
  | { status: "idle" }
  | { status: "done"; email: string }
  | { status: "invalid"; message: string }
  | { status: "refused"; message: string };

export const initialWaitlistState: WaitlistState = { status: "idle" };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const waitlistRequestSchema = z.object({
  email: z.string().trim().regex(EMAIL),
  query: z.string().trim().min(2).max(80),
  botToken: z.string().trim().min(1),
});
