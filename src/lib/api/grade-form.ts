import "server-only";

import { backendFetch } from "./backend-fetch";
import { gradeConsent } from "./legal";
import type { GradePage, ScanIntro, SelectedPlace } from "./grade-draft";
import { withMapsAttribution } from "./place-search";
import {
  categoryPrefill,
  gradeCopy,
  gradeFormSchema,
  heardFromChoices,
  placeSelectionSchema,
  selectedWebsite,
  type PlaceSelection,
} from "./places";
import { wording, wordingEntries } from "./wording";

const FORM_TIMEOUT_MS = 2_500;
const SELECT_TIMEOUT_MS = 8_000;

export type { GradeDraft, GradePage } from "./grade-draft";

type GradeQuery = {
  placeId: string;
  session: string;
  name: string;
  website: string;
};

function selectedPlace(place: PlaceSelection): SelectedPlace {
  return {
    placeId: place.placeId,
    selection: place.selection,
    name: place.name,
    address: place.address,
    website: selectedWebsite(place),
    websiteOptional: !place.website,
  };
}

async function selectPlace(placeId: string, sessionToken: string): Promise<PlaceSelection | null> {
  try {
    const response = await backendFetch("/api/v1/places/select", {
      method: "POST",
      body: { placeId, sessionToken },
      signal: AbortSignal.timeout(SELECT_TIMEOUT_MS),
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
    const response = await backendFetch("/api/v1/places/form", {
      signal: AbortSignal.timeout(FORM_TIMEOUT_MS),
    });

    if (!response.ok) return null;

    const parsed = gradeFormSchema.safeParse(await response.json());

    return parsed.success ? parsed.data.stamp : null;
  } catch {
    return null;
  }
}

function scanIntro(entries: Record<string, string>): ScanIntro {
  return {
    title: wording(entries, "site.scan.get_your_free_visibility_grade", "Get your free Visibility Grade"),
    lead: wording(
      entries,
      "site.scan.we_check_your_website_your_google_e68d",
      "We check how your business shows up in search, on maps, in reviews and in AI answers, and email you your free grade, usually within 15 minutes.",
    ),
    stepsTitle: wording(entries, "site.scan.what_happens_next", "What happens next"),
    steps: [
      wording(
        entries,
        "site.scan.we_email_you_a_link_at",
        "We email you a link at once, so you can come back to your grade.",
      ),
      wording(
        entries,
        "site.scan.we_check_your_website_your_google",
        "We check your website, your Google listing, your place on Google Maps and a sample AI answer. It usually takes about 15 minutes.",
      ),
      wording(
        entries,
        "site.scan.you_get_your_letter_grade_by",
        "You get your letter grade by email, with a link to the page that shows your biggest finding and your easiest win.",
      ),
      wording(
        entries,
        "site.scan.nothing_is_charged_if_you_want",
        "Nothing is charged. If you want every finding, each with its evidence and how to fix it, you can buy the Full Report afterwards.",
      ),
    ],
  };
}

/** The free-grade form, pre-filled when the hero passed a picked business. */
export async function gradePage(query: GradeQuery): Promise<GradePage> {
  const [formResponse, entries, consent] = await Promise.all([
    backendFetch("/api/v1/places/form", {
      signal: AbortSignal.timeout(FORM_TIMEOUT_MS),
    }).catch(() => null),
    wordingEntries("site"),
    gradeConsent(),
  ]);

  const unavailable = wording(entries, "site.place_search.unavailable", gradeCopy.unavailable);
  const formJson = formResponse?.ok ? await formResponse.json().catch(() => null) : null;
  const form = gradeFormSchema.safeParse(formJson);

  const intro = scanIntro(entries);

  if (!form.success) return { draft: null, unavailable, intro };

  const selected = query.placeId && query.session ? await selectPlace(query.placeId, query.session) : null;
  const place = selected ? selectedPlace(selected) : null;
  const choice = categoryPrefill(selected?.categorySuggestions, form.data.categories);
  const words = form.data.words;

  return {
    unavailable,
    intro,
    draft: {
      stamp: form.data.stamp,
      categories: form.data.categories,
      states: form.data.states,
      defaultState: form.data.defaultState,
      bot: form.data.bot ?? null,
      addressSearch: form.data.addressSearch.available,
      search: await withMapsAttribution(form.data.search),
      place,
      name: place?.name || query.name,
      website: place?.website || query.website,
      category: choice.exact,
      suggestions: choice.suggested,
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
      },
      heardFrom: heardFromChoices(form.data.heardFrom, (key) =>
        wording(entries, key, key === form.data.heardFrom?.label ? "How did you hear about us? (optional)" : ""),
      ),
    },
  };
}
