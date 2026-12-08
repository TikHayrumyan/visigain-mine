import type { ReviewScore } from "@/lib/social-proof";

/**
 * The review sources under the hero.
 * `framed` puts the logo on the design's rounded tile; Google's mark has none.
 * Scores come from the API. A source the API does not send stays at zero.
 */
const REVIEW_RATINGS = [
  {
    name: "Google",
    score: "0",
    reviewCount: 0,
    logoSrc: "/images/reviews/google.svg",
    logoWidth: 30,
    logoHeight: 32,
    logoClass: "h-6 w-5.75 lg:h-8 lg:w-7.5",
    framed: false,
  },
  {
    name: "G2",
    score: "0",
    reviewCount: 0,
    logoSrc: "/images/reviews/g2.svg",
    logoWidth: 32,
    logoHeight: 32,
    logoClass: "size-6 lg:size-8",
    framed: true,
  },
  {
    name: "Capterra",
    score: "0",
    reviewCount: 0,
    logoSrc: "/images/reviews/capterra.png",
    logoWidth: 2500,
    logoHeight: 2500,
    logoClass: "size-6 object-cover lg:size-7.5",
    framed: true,
  },
  {
    name: "Trustpilot",
    score: "0",
    reviewCount: 0,
    logoSrc: "/images/reviews/trustpilot.png",
    logoWidth: 1200,
    logoHeight: 1200,
    logoClass: "size-6 object-cover lg:size-7.75",
    framed: true,
  },
] as const;

/** How full each of the five stars is, from the left, the way a Google score fills them. */
export function starFills(score: string): readonly number[] {
  const parsed = Number(score);
  const value = Number.isFinite(parsed) ? Math.min(5, Math.max(0, parsed)) : 0;
  return [0, 1, 2, 3, 4].map((index) => {
    const amount = value - index;
    if (amount >= 1) return 1;
    if (amount <= 0) return 0;
    return amount;
  });
}

export type ReviewRating = Omit<(typeof REVIEW_RATINGS)[number], "score" | "reviewCount"> & {
  score: string;
  reviewCount: number;
};

export function reviewRatings(scores: readonly ReviewScore[]): ReviewRating[] {
  return REVIEW_RATINGS.map((rating) => {
    const live = scores.find((item) => item.name.toLowerCase() === rating.name.toLowerCase());
    if (!live) return rating;
    return { ...rating, score: live.score, reviewCount: live.reviewCount };
  });
}
