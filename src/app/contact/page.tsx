import type { Metadata } from "next";
import { ContactHero } from "@/components/contact/contact-hero";
import { ContactSection } from "@/components/contact/contact-section";
import { contactBot } from "@/lib/api/site";

export const metadata: Metadata = {
  title: "Contact · Visigain",
  alternates: { canonical: "/contact" },
};

/** A short form, the office email, and the map. Booking a call is not wired up yet. */
export default async function ContactPage() {
  const bot = await contactBot();

  return (
    <>
      <ContactHero />
      <ContactSection siteKey={bot?.siteKey ?? null} action={bot?.action ?? null} />
    </>
  );
}
