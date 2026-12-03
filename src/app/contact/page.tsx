import type { Metadata } from "next";
import { ContactHero } from "@/components/contact/contact-hero";
import { ContactSection } from "@/components/contact/contact-section";
import { CONTACT_PERSON, contactSiteKey } from "@/lib/api/contact-bot";
import { wordingSentence } from "@/lib/api/wording";

export const metadata: Metadata = {
  title: "Contact · Visigain",
};

/** A short form, the office email, and the map. Booking a call is not wired up yet. */
export default async function ContactPage() {
  const [siteKey, personSentence] = await Promise.all([
    contactSiteKey(),
    wordingSentence("site.free_ai_check.we_could_not_confirm_that_you", CONTACT_PERSON),
  ]);

  return (
    <>
      <ContactHero />
      <ContactSection siteKey={siteKey} personSentence={personSentence} />
    </>
  );
}
