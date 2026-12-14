import type { Metadata } from "next";
import { Cta } from "@/components/home/cta/cta";
import { Faq } from "@/components/home/faq/faq";
import { PRICING_QUESTIONS } from "@/components/home/faq/questions";
import { Included } from "@/components/pricing/included";
import { PricingHero } from "@/components/pricing/pricing-hero";
import { livePricing } from "@/lib/api/pricing";

export const metadata: Metadata = {
  title: "Pricing · Visigain",
  alternates: { canonical: "/pricing" },
};

/** Plans, what each one includes, and the pricing questions. */
export default async function PricingPage() {
  const pricing = await livePricing();

  return (
    <>
      <PricingHero pricing={pricing} />
      <Included prices={pricing ?? undefined} />
      <Faq
        questions={pricing?.questions ?? PRICING_QUESTIONS}
        heading="Questions about pricing"
        action={{ href: "/faq", label: "All questions" }}
      />
      <Cta track={{ id: "pricing_band_get_grade", location: "body" }} />
    </>
  );
}
