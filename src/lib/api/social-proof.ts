import "server-only";

import { backendFetch } from "./backend-fetch";
import { reviewScores, testimonialCards, type ReviewScore, type TestimonialCard } from "../social-proof";

const TIMEOUT_MS = 2_500;

async function readJson(path: string): Promise<unknown> {
  const response = await backendFetch(path, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) return null;
  return response.json();
}

/** Real testimonials only. Nothing to show becomes an empty list. */
export async function loadTestimonials(): Promise<TestimonialCard[]> {
  try {
    return testimonialCards(await readJson("/api/v1/testimonials"));
  } catch {
    return [];
  }
}

/** Live scores for the review row. A failure or an empty list leaves every source at zero. */
export async function loadReviewScores(): Promise<ReviewScore[]> {
  try {
    return reviewScores(await readJson("/api/v1/review-ratings"));
  } catch {
    return [];
  }
}
