import { describe, expect, it } from "vitest";
import { reviewRatings, starFills } from "@/components/home/review-ratings/ratings";
import { reviewScores, testimonialCards } from "@/lib/social-proof";

describe("testimonials", () => {
  it("hides the block when the API has no items", () => {
    expect(testimonialCards({ items: [] })).toEqual([]);
  });

  it("fills the existing card from the documented fields", () => {
    const [card] = testimonialCards({
      items: [
        {
          id: "1",
          name: "Dana Example",
          role: "Owner",
          company: "Harborlight Aesthetics",
          city: "Santa Monica",
          quote: "Invented words for the sample.",
          resultValue: "+38%",
          resultLabel: "More calls from Google",
          photoUrl: null,
          companyLogoUrl: null,
        },
      ],
    });

    expect(card?.letter).toBe("H");
    expect(card?.role).toBe("Owner at Harborlight Aesthetics · Santa Monica");
    expect(card?.metric).toBe("+38%");
    expect(card?.photo).toBeNull();
  });

  it("keeps a portrait only from the documented media address", () => {
    const [kept] = testimonialCards({
      items: [
        {
          name: "Dana Example",
          quote: "A real sentence.",
          photoUrl: "https://visigain.com/api/v1/media/avatars/dana.jpg",
        },
      ],
    });
    const [dropped] = testimonialCards({
      items: [
        {
          name: "Dana Example",
          quote: "A real sentence.",
          photoUrl: "https://example.com/dana.jpg",
        },
      ],
    });

    expect(kept?.photo).toBe("https://visigain.com/api/v1/media/avatars/dana.jpg");
    expect(dropped?.photo).toBeNull();
  });
});

describe("review ratings", () => {
  it("shows zero until a source arrives, then keeps that source's design", () => {
    const empty = reviewRatings(reviewScores({ items: [] }));
    expect(empty.map((item) => item.score)).toEqual(["0", "0", "0", "0"]);
    expect(empty.map((item) => item.reviewCount)).toEqual([0, 0, 0, 0]);
    expect(empty.map((item) => item.logoSrc)).toEqual([
      "/images/reviews/google.svg",
      "/images/reviews/g2.svg",
      "/images/reviews/capterra.png",
      "/images/reviews/trustpilot.png",
    ]);

    const live = reviewRatings(reviewScores({ items: [{ name: "Google", score: 4.8, reviewCount: 12 }] }));
    expect(live[0]?.score).toBe("4.8");
    expect(live[0]?.reviewCount).toBe(12);
    expect(live[0]?.logoSrc).toBe("/images/reviews/google.svg");
    expect(live[1]?.score).toBe("0");
  });

  it("fills stars from the left and leaves a zero score empty", () => {
    expect(starFills("0")).toEqual([0, 0, 0, 0, 0]);
    expect(starFills("5")).toEqual([1, 1, 1, 1, 1]);
    expect(starFills("4.8")[4]).toBeCloseTo(0.8);
    expect(starFills("3.2").slice(0, 4)).toEqual([1, 1, 1, expect.closeTo(0.2)]);
  });
});
