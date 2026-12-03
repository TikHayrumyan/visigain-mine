import "server-only";

import { backendApiOrigin, backendSiteOrigin } from "./backend";
import { gradeConsent } from "./legal";
import type { GradeCopy, GradePage, SelectedPlace } from "./grade-draft";
import { gradeCopy, gradeFormSchema, placeSelectionSchema, type PlaceSelection } from "./places";
import { wording, wordingEntries } from "./wording";

const FORM_TIMEOUT_MS = 2_500;
const SELECT_TIMEOUT_MS = 8_000;

export type { GradeDraft, GradePage } from "./grade-draft";

type GradeQuery = {
  placeId: string;
  session: string;
  /** A selection the free-tools check already holds, so the form does not ask Google again. */
  selection: string;
  name: string;
  website: string;
  address: string;
};

function headers(): HeadersInit {
  return { accept: "application/json", origin: backendSiteOrigin() };
}

function selectedPlace(place: PlaceSelection): SelectedPlace {
  return {
    placeId: place.placeId,
    selection: place.selection,
    name: place.name,
    address: place.address,
    website: place.domain || place.website || "",
    websiteOptional: !place.website,
  };
}

async function selectPlace(placeId: string, sessionToken: string): Promise<PlaceSelection | null> {
  try {
    const response = await fetch(`${backendApiOrigin()}/api/v1/places/select`, {
      method: "POST",
      headers: { ...headers(), "content-type": "application/json" },
      body: JSON.stringify({ placeId, sessionToken }),
      signal: AbortSignal.timeout(SELECT_TIMEOUT_MS),
      cache: "no-store",
    });

    if (!response.ok) return null;

    const parsed = placeSelectionSchema.safeParse(await response.json());

    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** A new stamp after the one on the page expired. The typed values stay. */
export async function freshStamp(): Promise<string | null> {
  try {
    const response = await fetch(`${backendApiOrigin()}/api/v1/places/form`, {
      headers: headers(),
      signal: AbortSignal.timeout(FORM_TIMEOUT_MS),
      cache: "no-store",
    });

    if (!response.ok) return null;

    const parsed = gradeFormSchema.safeParse(await response.json());

    return parsed.success ? parsed.data.stamp : null;
  } catch {
    return null;
  }
}

/** The free-grade form, pre-filled when the hero passed a picked business. */
export async function gradePage(query: GradeQuery): Promise<GradePage> {
  const [formResponse, entries, consent] = await Promise.all([
    fetch(`${backendApiOrigin()}/api/v1/places/form`, {
      headers: headers(),
      signal: AbortSignal.timeout(FORM_TIMEOUT_MS),
      next: { revalidate: 60 },
    }).catch(() => null),
    wordingEntries("site"),
    gradeConsent(),
  ]);

  const unavailable = wording(entries, "site.place_search.unavailable", gradeCopy.unavailable);
  const formJson = formResponse?.ok ? await formResponse.json().catch(() => null) : null;
  const form = gradeFormSchema.safeParse(formJson);

  if (!form.success) return { draft: null, unavailable };

  const held: SelectedPlace | null =
    query.placeId && query.selection
      ? {
          placeId: query.placeId,
          selection: query.selection,
          name: query.name,
          address: query.address,
          website: query.website,
          websiteOptional: query.website.length === 0,
        }
      : null;
  const selected = held
    ? null
    : query.placeId && query.session
      ? await selectPlace(query.placeId, query.session)
      : null;
  const place = held ?? (selected ? selectedPlace(selected) : null);
  const words = form.data.words;

  return {
    unavailable,
    draft: {
      stamp: form.data.stamp,
      categories: form.data.categories,
      states: form.data.states,
      defaultState: form.data.defaultState,
      bot: form.data.bot ?? null,
      addressSearch: form.data.addressSearch.available,
      search: form.data.search,
      place,
      name: place?.name || query.name,
      website: place?.website || query.website,
      notice: query.placeId && !place ? wording(entries, "site.place_search.not_found", gradeCopy.notFound) : null,
      copy: {
        detailsTitle: wording(entries, words.details_title ?? "", gradeCopy.detailsTitle),
        fieldName: wording(entries, words.field_name ?? "", gradeCopy.fieldName),
        fieldAddress: wording(entries, words.field_address ?? "", gradeCopy.fieldAddress),
        fieldWebsite: wording(entries, words.field_website ?? "", gradeCopy.fieldWebsite),
        fieldCategory: wording(entries, words.field_category ?? "", gradeCopy.fieldCategory),
        categoryTitle: wording(entries, words.category_title ?? "", gradeCopy.categoryTitle),
        noWebsite: wording(entries, words.no_website ?? "", gradeCopy.noWebsite),
        confirmNo: wording(entries, words.confirm_no ?? "", gradeCopy.confirmNo),
        notFound: wording(entries, "site.place_search.not_found", gradeCopy.notFound),
        unavailable,
        cityError: wording(entries, "site.place_search.invalid_city", gradeCopy.cityError),
        websiteRequired: wording(entries, "site.place_search.website_required", gradeCopy.websiteRequired),
        emailLabel: gradeCopy.emailLabel,
        button: wording(entries, "site.scan.grade_my_business", gradeCopy.button),
        working: wording(entries, "site.scan.working", gradeCopy.working),
        consent: consent?.freeScan ?? gradeCopy.consent,
        marketing: consent?.marketing ?? gradeCopy.marketing,
        collect: wording(entries, "site.scan.what_we_collect_on_this_form", gradeCopy.collect),
        weekly: wording(entries, "site.scan.one_free_grade_per_website_each", gradeCopy.weekly),
        checkFailed: wording(entries, "site.free_ai_check.we_could_not_confirm_that_you", gradeCopy.checkFailed),
      },
    },
  };
}
