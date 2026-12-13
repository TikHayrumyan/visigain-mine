"use client";

import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useId } from "react";
import { starFills, type ReviewRating } from "./ratings";

/** From the page timeline: each badge fades and rises 16px in 0.6s, the next starting 0.08s later. */
const FADE_SECONDS = 0.6;
const STAGGER_SECONDS = 0.08;

/** The row of review ratings under the hero: one line on a wide screen, two on a phone. */
export function ReviewRatings({ ratings }: { ratings: readonly ReviewRating[] }) {
  if (ratings.length === 0) return null;

  return (
    <section
      aria-label="Review ratings"
      className="grid grid-cols-[max-content_max-content] items-start justify-center gap-x-6 gap-y-5 px-5 pt-7 pb-2 lg:flex lg:items-center lg:gap-14 lg:px-0 lg:pt-10"
    >
      {ratings.map((rating, index) => (
        <RatingBadge key={rating.name} rating={rating} index={index} />
      ))}
    </section>
  );
}

/** The star from the design, drawn once and repeated across the five slots. */
const STAR =
  "M7.61502 3.32989C8.12741 2.09795 9.87259 2.09795 10.385 3.32989L11.0287 4.87754C11.2447 5.39689 11.7331 5.75175 12.2938 5.7967L13.9646 5.93065C15.2946 6.03727 15.8339 7.69703 14.8206 8.56503L13.5476 9.65548C13.1204 10.0214 12.9338 10.5956 13.0644 11.1427L13.4533 12.7731C13.7629 14.071 12.351 15.0968 11.2123 14.4013L9.78188 13.5276C9.30186 13.2344 8.69814 13.2344 8.21812 13.5276L6.78767 14.4013C5.64902 15.0968 4.23714 14.071 4.54672 12.7731L4.93564 11.1427C5.06615 10.5956 4.87959 10.0214 4.45241 9.65548L3.17942 8.56503C2.16612 7.69703 2.70541 6.03727 4.03539 5.93065L5.70621 5.7967C6.26689 5.75175 6.75531 5.39689 6.97132 4.87754L7.61502 3.32989Z";

function StarShapes({ className }: { className: string }) {
  return (
    <g className={className}>
      {[0, 1, 2, 3, 4].map((index) => (
        <path key={index} d={STAR} transform={`translate(${index * 18} 0)`} />
      ))}
    </g>
  );
}

function Stars({ score }: { score: string }) {
  const id = useId().replaceAll(":", "");
  const fills = starFills(score);
  const value = fills.reduce((sum, amount) => sum + amount, 0);

  return (
    <svg viewBox="0 0 90 18" aria-hidden="true" className="h-3.5 w-17.5 lg:h-4.5 lg:w-22.5">
      <StarShapes className="fill-line-darken" />
      {value > 0 ? (
        <>
          <clipPath id={id}>
            <rect width={(value / 5) * 90} height="18" />
          </clipPath>
          <g clipPath={`url(#${id})`}>
            <StarShapes className="fill-grade-c" />
          </g>
        </>
      ) : null}
    </svg>
  );
}

/** One source. It reveals when the row enters the screen; with reduced motion it is shown as-is. */
function RatingBadge({ rating, index }: { rating: ReviewRating; index: number }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className="flex items-center gap-2 lg:gap-2.5"
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={
        reduceMotion ? { duration: 0 } : { duration: FADE_SECONDS, delay: index * STAGGER_SECONDS, ease: "easeOut" }
      }
    >
      <span
        className={`flex size-7 shrink-0 items-center justify-center ${rating.framed ? "overflow-hidden rounded-md" : ""} lg:size-9`}
      >
        <Image
          src={rating.logoSrc}
          alt={rating.name}
          width={rating.logoWidth}
          height={rating.logoHeight}
          sizes="32px"
          className={rating.logoClass}
        />
      </span>
      <span className="flex flex-col gap-1 lg:gap-0.75">
        <Stars score={rating.score} />
        <span className="flex items-center gap-1.5 text-label-m lg:gap-2 lg:text-label-l">
          <span className="text-fg underline decoration-dotted decoration-from-font underline-offset-2">
            {rating.score}
          </span>
          <span className="h-3 w-px bg-line-darken lg:h-4" />
          <span className="text-faint">{rating.reviewCount} Reviews</span>
        </span>
      </span>
    </motion.div>
  );
}
