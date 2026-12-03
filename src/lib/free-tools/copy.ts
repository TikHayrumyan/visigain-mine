import { wording } from "@/lib/api/wording";
import type { CrawlerAccess } from "./result";

/** Live catalogue sentences, used when a wording request fails. */
const FALLBACK = {
  crawlersTitle: "Can AI assistants read your website?",
  crawlersLead: "Enter your website. We read its robots.txt and its home page and show which AI crawlers it lets in.",
  crawlersButton: "Check my website",
  profileTitle: "Is your Google Business Profile complete?",
  profileLead: "Find your business. We check what its public Google listing shows against a short checklist.",
  profileButton: "Check this listing",
  profileSearch: "Find my business",
  profileNone: "No business found. Try its name and its city.",
  fieldWebsite: "Your website",
  fieldBusiness: "Your business's name",
  placeholder: "e.g. Sunrise Dental, San Diego",
  attribution: "Google Maps",
  allowed: "Allowed",
  partly: "Allowed, with some pages blocked",
  blocked: "Blocked",
  unknownAccess: "We couldn't tell",
  robotsError:
    "Your robots.txt answered with an error, so many crawlers treat the whole website as blocked until it's fixed.",
  robotsMissing: "Your website has no robots.txt, so every crawler may read it.",
  robotsUnreachable: "We couldn't load your robots.txt, so we can't say which crawlers it lets in.",
  siteUnreachable: "We couldn't reach that website. Check the address and try again.",
  directives: "Your home page also tells crawlers:",
  userInitiated:
    "This crawler visits a page only when a person asks an assistant about it, and may not follow robots.txt.",
  present: "Present",
  missing: "Missing",
  unknownState: "Not shown publicly",
  completeness: "[present] of [checked] items present",
  descriptionNote: "Google doesn't share the description you wrote, so we can't check it here.",
  unavailable: "This check isn't available right now. Please try again later.",
  grade: "Get your free Visibility Grade",
  websiteInvalid: "That doesn't look like a website address. Try something like yourbusiness.com.",
  person: "We could not confirm that you are a person. Please try once more.",
  invalidForm: "Something in the form wasn't right. Please check and try again.",
  rate: "Try again in a little while",
  failed: "Something went wrong on our side. Please try again in a minute.",
  working: "Working…",
} as const;

const ITEM_KEYS = {
  address: "site.free_tools.item_address",
  description: "site.free_tools.item_description",
  hours: "site.free_tools.item_hours",
  open: "site.free_tools.item_open",
  other_categories: "site.free_tools.item_other_categories",
  phone: "site.free_tools.item_phone",
  photos: "site.free_tools.item_photos",
  primary_category: "site.free_tools.item_primary_category",
  rating: "site.free_tools.item_rating",
  reviews: "site.free_tools.item_reviews",
  website: "site.free_tools.item_website",
} as const;

export type ProfileItemId = keyof typeof ITEM_KEYS;

const ITEM_FALLBACK: Record<ProfileItemId, string> = {
  address: "Address",
  description: "Business description",
  hours: "Opening hours",
  open: "Shown as open",
  other_categories: "More categories",
  phone: "Phone number",
  photos: "Photos",
  primary_category: "Main category",
  rating: "Star rating",
  reviews: "Reviews",
  website: "Website",
};

export type ToolCopy = {
  crawlersTitle: string;
  crawlersLead: string;
  crawlersButton: string;
  profileTitle: string;
  profileLead: string;
  profileButton: string;
  profileSearch: string;
  profileNone: string;
  fieldWebsite: string;
  fieldBusiness: string;
  placeholder: string;
  attribution: string;
  access: Record<CrawlerAccess, string>;
  robotsError: string;
  robotsMissing: string;
  robotsUnreachable: string;
  siteUnreachable: string;
  directives: string;
  userInitiated: string;
  state: Record<"present" | "missing" | "unknown", string>;
  items: Record<ProfileItemId, string>;
  completeness: string;
  descriptionNote: string;
  unavailable: string;
  grade: string;
  websiteInvalid: string;
  person: string;
  invalidForm: string;
  rate: string;
  failed: string;
  working: string;
};

export function toolCopy(site: Record<string, string>, errors: Record<string, string>): ToolCopy {
  const line = (entries: Record<string, string>, key: string, fallback: string) => wording(entries, key, fallback);

  return {
    crawlersTitle: line(site, "site.free_tools.crawlers_title", FALLBACK.crawlersTitle),
    crawlersLead: line(site, "site.free_tools.crawlers_lead", FALLBACK.crawlersLead),
    crawlersButton: line(site, "site.free_tools.crawlers_button", FALLBACK.crawlersButton),
    profileTitle: line(site, "site.free_tools.profile_title", FALLBACK.profileTitle),
    profileLead: line(site, "site.free_tools.profile_lead", FALLBACK.profileLead),
    profileButton: line(site, "site.free_tools.profile_button", FALLBACK.profileButton),
    profileSearch: line(site, "site.free_tools.profile_search_button", FALLBACK.profileSearch),
    profileNone: line(site, "site.free_tools.profile_none_found", FALLBACK.profileNone),
    fieldWebsite: line(site, "site.free_tools.field_website", FALLBACK.fieldWebsite),
    fieldBusiness: line(site, "site.free_tools.field_business", FALLBACK.fieldBusiness),
    placeholder: line(site, "site.place_search.input_placeholder", FALLBACK.placeholder),
    attribution: line(site, "site.place_search.attribution", FALLBACK.attribution),
    access: {
      allowed: line(site, "site.free_tools.access_allowed", FALLBACK.allowed),
      partly_blocked: line(site, "site.free_tools.access_partly_blocked", FALLBACK.partly),
      blocked: line(site, "site.free_tools.access_blocked", FALLBACK.blocked),
      unknown: line(site, "site.free_tools.access_unknown", FALLBACK.unknownAccess),
    },
    robotsError: line(site, "site.free_tools.robots_error", FALLBACK.robotsError),
    robotsMissing: line(site, "site.free_tools.robots_missing", FALLBACK.robotsMissing),
    robotsUnreachable: line(site, "site.free_tools.robots_unreachable", FALLBACK.robotsUnreachable),
    siteUnreachable: line(site, "site.free_tools.site_unreachable", FALLBACK.siteUnreachable),
    directives: line(site, "site.free_tools.page_directives", FALLBACK.directives),
    userInitiated: line(site, "site.free_tools.user_initiated", FALLBACK.userInitiated),
    state: {
      present: line(site, "site.free_tools.state_present", FALLBACK.present),
      missing: line(site, "site.free_tools.state_missing", FALLBACK.missing),
      unknown: line(site, "site.free_tools.state_unknown", FALLBACK.unknownState),
    },
    items: {
      address: line(site, ITEM_KEYS.address, ITEM_FALLBACK.address),
      description: line(site, ITEM_KEYS.description, ITEM_FALLBACK.description),
      hours: line(site, ITEM_KEYS.hours, ITEM_FALLBACK.hours),
      open: line(site, ITEM_KEYS.open, ITEM_FALLBACK.open),
      other_categories: line(site, ITEM_KEYS.other_categories, ITEM_FALLBACK.other_categories),
      phone: line(site, ITEM_KEYS.phone, ITEM_FALLBACK.phone),
      photos: line(site, ITEM_KEYS.photos, ITEM_FALLBACK.photos),
      primary_category: line(site, ITEM_KEYS.primary_category, ITEM_FALLBACK.primary_category),
      rating: line(site, ITEM_KEYS.rating, ITEM_FALLBACK.rating),
      reviews: line(site, ITEM_KEYS.reviews, ITEM_FALLBACK.reviews),
      website: line(site, ITEM_KEYS.website, ITEM_FALLBACK.website),
    },
    completeness: line(site, "site.free_tools.completeness", FALLBACK.completeness),
    descriptionNote: line(site, "site.free_tools.description_note", FALLBACK.descriptionNote),
    unavailable: line(site, "site.free_tools.unavailable", FALLBACK.unavailable),
    grade: line(site, "site.free_tools.free_grade_cta", FALLBACK.grade),
    websiteInvalid: line(site, "site.free_ai_check.that_doesn_t_look_like_a", FALLBACK.websiteInvalid),
    person: line(site, "site.free_ai_check.we_could_not_confirm_that_you", FALLBACK.person),
    invalidForm: line(errors, "errors.invalid_form", FALLBACK.invalidForm),
    rate: line(errors, "errors.too_many_requests.try_again_in_a_little_while", FALLBACK.rate),
    failed: line(errors, "errors.global_error.something_went_wrong_on_our_side", FALLBACK.failed),
    working: line(site, "site.scan.working", FALLBACK.working),
  };
}
