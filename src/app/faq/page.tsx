import type { Metadata } from "next";
import { FaqTitle } from "@/components/faq/faq-title";
import { Cta } from "@/components/home/cta/cta";
import { Faq } from "@/components/home/faq/faq";
import { faqQuestions } from "@/components/home/faq/faq-answer";
import { liveFaq } from "@/lib/api/faq";

export const metadata: Metadata = {
  title: "Frequently asked questions · Visigain",
  alternates: { canonical: "/faq" },
};

/** The standalone FAQ: the same header, list, scan panel and footer as Home, with its own title. */
export default async function FaqPage() {
  const questions = faqQuestions((await liveFaq()) ?? []);

  return (
    <>
      <FaqTitle />
      <Faq layout="stack" questions={questions} />
      <Cta track={{ id: "faq_get_grade", location: "faq" }} />
    </>
  );
}
