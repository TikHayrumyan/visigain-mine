import type { Metadata } from "next";
import { Hero } from "@/components/home/hero/hero";
import { placeSearchSettings } from "@/lib/api/place-search";
import { reviewRatings } from "@/components/home/review-ratings/ratings";
import { ReviewRatings } from "@/components/home/review-ratings/review-ratings";
import { AiVisibility } from "@/components/home/ai-visibility/ai-visibility";
import { KeyFeatures } from "@/components/home/key-features/key-features";
import { Testimonials } from "@/components/home/testimonials/testimonials";
import { HowItWorks } from "@/components/home/how-it-works/how-it-works";
import { PLANS, withApiPrices } from "@/components/home/plans/catalog";
import { Plans } from "@/components/home/plans/plans";
import { livePricing } from "@/lib/api/pricing";
import { loadReviewScores, loadTestimonials } from "@/lib/api/social-proof";
import { whoItsForContent } from "@/lib/api/who-its-for";
import { Faq } from "@/components/home/faq/faq";
import { faqQuestions } from "@/components/home/faq/faq-answer";
import { liveFaq } from "@/lib/api/faq";
import { Cta } from "@/components/home/cta/cta";
import { wording, wordingEntries } from "@/lib/api/wording";
import { WhoItsFor } from "@/components/home/who-its-for/who-its-for";
import { YouVsTop } from "@/components/home/you-vs-top/you-vs-top";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [search, pricing, audience, testimonials, scores, faq, entries] = await Promise.all([
    placeSearchSettings(),
    livePricing(),
    whoItsForContent(),
    loadTestimonials(),
    loadReviewScores(),
    liveFaq("homepage"),
    wordingEntries("site"),
  ]);

  return (
    <>
      <Hero
        search={search}
        badge={wording(
          entries,
          "site.home_brand.for_local_businesses",
          "For local businesses across the United States",
        )}
        title={wording(
          entries,
          "site.home_brand.know_how_visible_you_are_then",
          "Make your business visible in search and AI. Start free.",
        )}
        lead={wording(
          entries,
          "site.home_brand.your_visibility_grade_a_to_f",
          "Your Visibility Grade, A to F, across Google, AI assistants and your own website, with your biggest finding and your easiest win. The Full Report adds every fix, in order, and how you compare with the businesses Google shows first.",
        )}
      />
      <ReviewRatings ratings={reviewRatings(scores).filter((rating) => rating.reviewCount > 0)} />
      <YouVsTop />
      <WhoItsFor content={audience} />
      <AiVisibility />
      <KeyFeatures />
      {testimonials.length > 0 ? <Testimonials items={testimonials} /> : null}
      <HowItWorks
        measure={wording(
          entries,
          "site.home.we_check_your_business_against_the",
          "We check how your business shows up in search, on maps, in reviews and in AI answers. It takes about 15 minutes.",
        )}
      />
      <Plans
        plans={pricing ? withApiPrices(PLANS, pricing) : PLANS}
        intro={wording(
          entries,
          "site.home_brand.start_free_upgrade_when_you_want",
          "Start free. Get the Full Report when you want every fix, Monitoring to track it every week, or Growth if you'd like us to do the work.",
        )}
      />
      <Faq questions={faqQuestions(faq ?? [])} />
      <Cta search={search} track={{ id: "home_band_get_grade", location: "body" }} />
    </>
  );
}
