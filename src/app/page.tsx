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
import { WhoItsFor } from "@/components/home/who-its-for/who-its-for";
import { YouVsTop } from "@/components/home/you-vs-top/you-vs-top";

export default async function HomePage() {
  const [search, pricing, audience, testimonials, scores, faq] = await Promise.all([
    placeSearchSettings(),
    livePricing(),
    whoItsForContent(),
    loadTestimonials(),
    loadReviewScores(),
    liveFaq("homepage"),
  ]);

  return (
    <>
      <Hero search={search} />
      <ReviewRatings ratings={reviewRatings(scores).filter((rating) => rating.reviewCount > 0)} />
      <YouVsTop />
      <WhoItsFor content={audience} />
      <AiVisibility />
      <KeyFeatures />
      {testimonials.length > 0 ? <Testimonials items={testimonials} /> : null}
      <HowItWorks />
      <Plans plans={pricing ? withApiPrices(PLANS, pricing) : PLANS} />
      <Faq questions={faqQuestions(faq ?? [])} />
      <Cta search={search} />
    </>
  );
}
