import { z } from "zod";

/**
 * Used when `GET /places/form` is slow or unreadable. These match the live contract,
 * so the field still searches instead of changing shape.
 */
export const PLACE_SEARCH_DEFAULTS = {
  available: true,
  minChars: 3,
  maxChars: 120,
  debounceMs: 300,
  maxSuggestions: 5,
} as const;

export const placeSearchSettingsSchema = z.object({
  available: z.boolean(),
  minChars: z.number().int().positive(),
  maxChars: z.number().int().positive(),
  debounceMs: z.number().int().nonnegative(),
  maxSuggestions: z.number().int().positive(),
});

export type PlaceSearchSettings = z.infer<typeof placeSearchSettingsSchema>;

/** The form answer is large. Only the search settings are kept. */
export const placesFormSchema = z
  .object({
    search: placeSearchSettingsSchema,
  })
  .passthrough();

export const placeSuggestionSchema = z
  .object({
    placeId: z.string().min(1),
    name: z.string(),
    address: z.string(),
  })
  .passthrough();

export type PlaceSuggestion = z.infer<typeof placeSuggestionSchema>;

export const placeSearchResponseSchema = z
  .object({
    suggestions: z.array(placeSuggestionSchema),
  })
  .passthrough();

const sessionTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{16,64}$/);

/** What the browser sends to our own `/api/v1/places/search`. */
export const placeSearchRequestSchema = z.object({
  input: z.string().trim().min(1).max(PLACE_SEARCH_DEFAULTS.maxChars),
  sessionToken: sessionTokenSchema,
});

/** What the browser sends when it picks one suggestion. */
export const placePickRequestSchema = z.object({
  placeId: z.string().trim().min(1),
  sessionToken: sessionTokenSchema,
});

/** `GET /places/form`, minus the search settings the hero already keeps. */
export const gradeFormSchema = z
  .object({
    stamp: z.string().min(1),
    categories: z.array(z.string().min(1)).min(1),
    states: z.array(z.string().min(1)).min(1),
    defaultState: z.string().min(1),
    bot: z
      .object({
        siteKey: z.string().min(1),
        action: z.string().min(1),
      })
      .optional(),
    search: placeSearchSettingsSchema,
    addressSearch: z.object({ available: z.boolean() }),
    words: z.record(z.string(), z.string()),
  })
  .passthrough();

export const placeSelectionSchema = z
  .object({
    placeId: z.string().min(1),
    name: z.string(),
    address: z.string(),
    website: z.string().nullish(),
    domain: z.string().nullish(),
    selection: z.string().min(1),
    categorySuggestions: z.unknown().optional(),
  })
  .passthrough();

export type PlaceSelection = z.infer<typeof placeSelectionSchema>;

const categorySuggestionsSchema = z
  .object({
    exact: z.string().nullable().optional(),
    suggested: z.array(z.string()).optional(),
  })
  .nullable();

/** The website box shows the domain. It stays empty when Google has no website. */
export function selectedWebsite(place: { website?: string | null; domain?: string | null }): string {
  if (!place.website) return "";
  return place.domain || place.website;
}

/** The scan page reads this. `selection` is the signed pick, so the page does not call select again. */
export function selectionSearch(place: PlaceSelection): URLSearchParams {
  const params = new URLSearchParams({
    place: place.placeId,
    selection: place.selection,
    name: place.name,
    address: place.address,
    website: selectedWebsite(place),
  });
  const parsed = categorySuggestionsSchema.safeParse(place.categorySuggestions);
  const exact = parsed.success ? parsed.data?.exact?.trim() ?? "" : "";
  if (exact) {
    params.set("category", exact);
    return params;
  }
  for (const item of (parsed.success ? (parsed.data?.suggested ?? []) : []).slice(0, 3)) {
    const name = item.trim();
    if (name) params.append("suggested", name);
  }
  return params;
}

/** The category to put in the field, or up to three suggestions when the engine has no exact match. */
export function categoryPrefill(
  value: unknown,
  categories: readonly string[],
): { exact: string; suggested: readonly string[] } {
  const parsed = categorySuggestionsSchema.safeParse(value);
  const allowed = new Set(categories);
  const exact = parsed.success && parsed.data?.exact && allowed.has(parsed.data.exact) ? parsed.data.exact : "";
  if (exact) return { exact, suggested: [] };
  const suggested = parsed.success ? (parsed.data?.suggested ?? []).filter((item) => allowed.has(item)).slice(0, 3) : [];
  return { exact: "", suggested };
}

export const addressSelectionSchema = z
  .object({
    formattedAddress: z.string().min(1),
    city: z.string().nullable(),
    state: z.string().nullable(),
  })
  .passthrough();

export type AddressSelection = z.infer<typeof addressSelectionSchema>;

export const gradeCopy = {
  detailsTitle: "Your business details",
  fieldName: "Business name",
  fieldAddress: "Address",
  fieldWebsite: "Website",
  fieldCategory: "Category",
  categoryTitle: "Which of these fits your business best?",
  noWebsite: "Your Google profile has no website. Add it if you have one (optional).",
  confirmNo: "Not my business, search again",
  notFound: "We couldn't load that business. Search again, or enter it below.",
  unavailable: "Business search isn't available right now. Enter your website and city.",
  cityError: "Please enter your city.",
  websiteRequired: "We couldn't find a website for this business. Please type it in.",
  emailLabel: "Your email",
  button: "Grade my business",
  working: "Working…",
  consent: "I agree to the Terms of Service and Privacy Policy",
  marketing: "Email me visibility tips and Visigain news. Unsubscribe any time.",
  collect: "What we collect on this form and why:",
  weekly:
    "One free grade per website each week. We use your email only to send the grade, unless you check the second box.",
} as const;
