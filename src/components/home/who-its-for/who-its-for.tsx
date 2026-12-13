"use client";

import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import type { WhoItsForContent } from "@/lib/api/categories";
import { Marquee } from "@/components/ui/marquee";
import { BUSINESS_GROUPS } from "./categories";
import { CategorySearch } from "./category-search";

/** Each tile fades and rises 40px; the next starts 0.08s later (the page timeline's 6.5–10.6s window). */
const TILE_RISE = 0.8;
const TILE_STAGGER = 0.08;

/** Four groups, then the business types running in three rows with a search pill over the middle. */
export function WhoItsFor({ content }: { content: WhoItsForContent }) {
  const reduceMotion = useReducedMotion();

  return (
    <section aria-labelledby="who-its-for-title" className="pt-16 lg:pt-30">
      <div className="mx-auto flex w-full max-w-360 flex-col gap-4 px-5 lg:flex-row lg:items-end lg:justify-between lg:px-30">
        <div className="flex flex-col gap-4">
          <p className="font-display text-title-s text-muted">Who it’s for</p>
          <h2 id="who-its-for-title" className="font-display text-headline-m text-fg lg:w-130 lg:text-headline-l">
            {content.heading}
          </h2>
        </div>
        <p className="text-body-l text-muted lg:w-124 lg:py-2">{content.sub}</p>
      </div>

      <div className="mt-7 flex flex-col gap-3 lg:mt-12 lg:gap-8">
        <div
          id="who-its-for-groups"
          className="scrollbar-none flex gap-3 overflow-x-auto overflow-y-hidden px-5 lg:mx-auto lg:w-full lg:max-w-360 lg:gap-5 lg:overflow-visible lg:px-30"
        >
          {(content.groups ?? BUSINESS_GROUPS).map((group, index) => (
            <motion.article
              key={group.name}
              className="relative h-90 w-65 shrink-0 overflow-hidden rounded-card lg:h-100 lg:w-auto lg:flex-1"
              initial={reduceMotion ? false : { opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={
                reduceMotion ? { duration: 0 } : { duration: TILE_RISE, delay: index * TILE_STAGGER, ease: "easeOut" }
              }
            >
              <Image
                src={group.image}
                alt={`${group.name} business group`}
                width={group.width}
                height={group.height}
                sizes="(min-width: 64rem) 285px, 260px"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-x-3 bottom-3 flex   justify-start h-24 flex-col gap-1 overflow-hidden rounded-card bg-surface px-4 py-3.5">
                <div className="flex  items-start justify-between gap-2">
                  <p className="line-clamp-2 min-w-0 font-display text-title-s text-fg">{group.name}</p>
                  <p className="shrink-0 text-body-l text-muted">{group.count}</p>
                </div>
                <p className="line-clamp-2 text-body-s text-muted">{group.examples}</p>
              </div>
            </motion.article>
          ))}
        </div>

        <div className="relative h-48">
          <div className="flex h-full flex-col justify-center gap-3">
            {content.rows ? (
              content.rows.map((row, index) => (
                <Marquee key={index} reverse={index === 1} pauseOnHover>
                  {row.map((name) => (
                    <span
                      key={name}
                      className="rounded-pill border border-line-darken bg-surface px-4 py-2.5 text-body-m whitespace-nowrap text-fg"
                    >
                      {name}
                    </span>
                  ))}
                </Marquee>
              ))
            ) : (
              <ChipSkeletons />
            )}
          </div>
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-linear-to-r from-bg to-transparent lg:w-60" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-linear-to-l from-bg to-transparent lg:w-60" />
          <div className="pointer-events-none absolute top-5 left-1/2 z-10 h-30 w-[calc(100%-2.5rem)] -translate-x-1/2 bg-[radial-gradient(ellipse_at_center,var(--color-bg)_35%,transparent_70%)] lg:h-37.5 lg:w-190" />
          <CategorySearch
            noMatch={content.noMatch}
            notify={content.notify}
            notifyDone={content.notifyDone}
            seeAll={content.seeAll}
            supported={content.supported}
            idleCount={content.idleCount}
            bot={content.bot}
          />
        </div>
      </div>
    </section>
  );
}

const SKELETON_ROWS = [
  ["w-28", "w-36", "w-24", "w-40", "w-32", "w-28", "w-44", "w-24"],
  ["w-32", "w-24", "w-40", "w-28", "w-36", "w-24", "w-32", "w-40"],
  ["w-24", "w-40", "w-28", "w-36", "w-32", "w-44", "w-28", "w-36"],
] as const;

/** Shown in place of the three chip rows when the catalog did not load. */
function ChipSkeletons() {
  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">Loading business types</span>
      {SKELETON_ROWS.map((row, index) => (
        <div key={index} aria-hidden className="flex gap-3 overflow-hidden">
          {row.map((width, pill) => (
            <span key={pill} className={`h-10 shrink-0 animate-pulse rounded-pill bg-line ${width}`} />
          ))}
        </div>
      ))}
    </div>
  );
}
