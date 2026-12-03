export type StoredChoice = "agree" | "opt_out" | null;

export type ChoiceView = {
  sharing: "on" | "off" | "gpc" | "unset";
  analyticsOn: boolean;
  saved: boolean;
  canAgree: boolean;
  canOptOut: boolean;
};

/**
 * One stored answer (`agree` or `opt_out`) plus the browser's Global Privacy Control signal.
 * GPC keeps sharing off for this visit and does not offer the agree button.
 */
export function choiceView(choice: StoredChoice, gpc: boolean): ChoiceView {
  if (gpc) {
    return {
      sharing: "gpc",
      analyticsOn: false,
      saved: choice === "opt_out",
      canAgree: false,
      canOptOut: choice !== "opt_out",
    };
  }

  if (choice === "agree") {
    return { sharing: "on", analyticsOn: true, saved: true, canAgree: false, canOptOut: true };
  }

  if (choice === "opt_out") {
    return { sharing: "off", analyticsOn: false, saved: true, canAgree: true, canOptOut: false };
  }

  return { sharing: "unset", analyticsOn: false, saved: false, canAgree: true, canOptOut: true };
}

/** The address named in the privacy policy for Google's analytics opt-out add-on. */
export const GOOGLE_ANALYTICS_OPT_OUT = "https://tools.google.com/dlpage/gaoptout";

/** The subject the privacy-choices sentence tells the visitor to use. */
export const OPT_OUT_SUBJECT = "Opt out.";

/** Catalogue lines for the privacy-choices page. The fallbacks are the live English sentences. */
export function privacyText(entries: Record<string, string>) {
  const line = (key: string, fallback: string) => entries[key]?.trim() || fallback;

  return {
    title: line("site.privacy_choices.your_privacy_choices", "Your privacy choices"),
    lead: line(
      "site.privacy_choices.turn_sharing_for_advertising_and_analytics",
      "Turn sharing for advertising and analytics cookies on or off for this browser, and see whether your Global Privacy Control signal is detected.",
    ),
    gpcLabel: line("site.privacy_choices.global_privacy_control", "Global Privacy Control"),
    gpcDetected: line(
      "site.privacy_choices.detected_sharing_is_off_for_this",
      "Detected — sharing is off for this browser.",
    ),
    gpcClear: line("site.privacy_choices.not_detected", "Not detected."),
    gpcOptedOut: line(
      "site.privacy_choices.opted_out_global_privacy_control_detected",
      "Opted out (Global Privacy Control detected).",
    ),
    shareLabel: line(
      "site.privacy_choices.share_my_information_for_advertising",
      "Share my information for advertising",
    ),
    sharingOn: line("site.privacy_choices.sharing_is_on", "Sharing is on."),
    optedOut: line("site.privacy_choices.you_have_opted_out", "You have opted out."),
    analyticsLabel: line("site.privacy_choices.analytics_cookies", "Analytics cookies"),
    analyticsOn: line("site.privacy_choices.analytics_cookies_are_on", "Analytics cookies are on."),
    analyticsOff: line("site.privacy_choices.analytics_cookies_are_off", "Analytics cookies are off."),
    saved: line("site.privacy_choices.saved_for_this_browser", "Saved for this browser."),
    partners: line(
      "site.privacy_choices.meta_linkedin_tiktok_and_other_ad",
      "Meta, LinkedIn, TikTok and other ad partners, when we run ads with them.",
    ),
    details: line(
      "site.privacy_choices.the_details_are_in_the_cookie_policy_link",
      "The details are in the {cookie_policy_link}.",
    ),
    explanation: line(
      "site.privacy_choices.turning_sharing_off_stops_advertising_pixels_and",
      "Turning sharing off stops advertising pixels and session recording on this site in this browser, and our servers stop sending conversion events for you. Your choice is stored in a cookie on this browser for 12 months; it does not apply to other browsers or devices. To opt out for information we hold about you by name or email, email {public_email} with the subject “Opt out.” To opt out of Google Analytics everywhere, install {google_s_opt_link}.",
    ),
    googleAddOn: line("site.privacy_choices.google_s_opt_out_browser_add", "Google's opt-out browser add-on"),
    cookiePolicy: line("common.legal_links.cookie_policy", "Cookie Policy"),
  };
}
