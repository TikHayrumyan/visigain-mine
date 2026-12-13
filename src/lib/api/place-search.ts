import "server-only";

import { backendFetch } from "./backend-fetch";
import { wordingSentence } from "./wording";
import { PLACE_SEARCH_DEFAULTS, placesFormSchema, type PlaceSearchSettings } from "./places";

const FORM_TIMEOUT_MS = 2_500;

/** Search settings for the hero field. A failure keeps the field as it is. */
export async function placeSearchSettings(): Promise<PlaceSearchSettings> {
  try {
    const response = await backendFetch("/api/v1/places/form", {
      signal: AbortSignal.timeout(FORM_TIMEOUT_MS),
    });

    if (!response.ok) return { ...PLACE_SEARCH_DEFAULTS, mapsAttribution: null };

    const parsed = placesFormSchema.safeParse(await response.json());

    if (!parsed.success) return { ...PLACE_SEARCH_DEFAULTS, mapsAttribution: null };

    return withMapsAttribution(parsed.data.search);
  } catch {
    return { ...PLACE_SEARCH_DEFAULTS, mapsAttribution: null };
  }
}

type SearchSettings = PlaceSearchSettings extends infer Settings ? Omit<Settings, "mapsAttribution"> : never;

/** The attribution sentence is a wording. The form only says whether the source is Google Maps. */
export async function withMapsAttribution(search: SearchSettings): Promise<PlaceSearchSettings> {
  if (search.attribution !== "google_maps") return { ...search, mapsAttribution: null };

  return {
    ...search,
    mapsAttribution: await wordingSentence("site.place_search.attribution", "Google Maps"),
  };
}
