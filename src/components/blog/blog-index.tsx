"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { OUTLINE_LINK } from "@/components/ui/button-styles";
import { BlogNotice } from "./blog-notice";
import { blogChipClass } from "./chip";
import type { BlogCard, BlogChip, BlogNoticeContent } from "./index-model";

const EASE = [0, 0, 0.58, 1] as const;

function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.35 }}
      transition={reduceMotion ? { duration: 0 } : { duration: 0.6, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

function Card({ card }: { card: BlogCard }) {
  return (
    <Link
      href={`/articles/${card.slug}`}
      className={`group flex rounded-panel-sm border border-line bg-surface no-underline transition-colors duration-300 ease-reveal hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
        card.featured
          ? "flex-col gap-6 p-6 lg:flex-row lg:items-end lg:justify-between lg:p-8"
          : "h-full flex-col gap-3 p-6 lg:p-8"
      }`}
    >
      <span className={`flex flex-col gap-3 ${card.featured ? "max-w-200" : ""}`}>
        {card.eyebrow ? <span className="text-label-s text-faint">{card.eyebrow}</span> : null}
        <h3
          className={`font-display text-fg group-hover:underline ${card.featured ? "text-headline-m" : "text-title-l"}`}
        >
          {card.title}
        </h3>
        {card.summary ? <span className="text-body-l text-muted">{card.summary}</span> : null}
        {card.tags.length > 0 ? <span className="text-label-s text-faint">{card.tags.join(" · ")}</span> : null}
      </span>
      {card.meta ? (
        <span className={`text-label-m text-faint ${card.featured ? "lg:shrink-0" : "mt-auto pt-3"}`}>{card.meta}</span>
      ) : null}
    </Link>
  );
}

/** The writing section: the intro, the category chips, and the pieces that are actually published. */
export function BlogIndex({
  chips,
  cards,
  notice,
  olderHref,
  newestHref,
}: {
  chips: readonly BlogChip[];
  cards: readonly BlogCard[];
  notice: BlogNoticeContent | null;
  olderHref: string | null;
  newestHref: string | null;
}) {
  const featured = cards.find((card) => card.featured) ?? null;
  const rest = cards.filter((card) => card !== featured);

  return (
    <section aria-labelledby="blog-writing" className="bg-bg pt-16 lg:pt-30">
      <div className="mx-auto flex w-full max-w-360 flex-col gap-10 px-5 lg:gap-12 lg:px-30">
        <Reveal className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-4">
            <p className="font-display text-title-s text-muted">The writing</p>
            <h2 id="blog-writing" className="font-display text-headline-m text-fg lg:w-140 lg:text-headline-l">
              Notes and definitions.
            </h2>
          </div>
          <p className="text-body-l text-muted lg:w-124 lg:py-2">
            How a local business shows up, and what the Visibility Grade is measuring. A piece appears here when it is
            published.
          </p>
        </Reveal>

        {chips.length > 0 ? (
          <Reveal className="flex flex-wrap gap-2" delay={0.06}>
            {chips.map((chip) => (
              <Link
                key={`${chip.href}-${chip.name}`}
                href={chip.href}
                aria-current={chip.active ? "page" : undefined}
                className={blogChipClass(chip.active)}
              >
                {chip.name}
              </Link>
            ))}
          </Reveal>
        ) : null}

        {notice ? (
          <Reveal delay={0.08}>
            <BlogNotice heading="h3" title={notice.title} text={notice.text} action={notice.action} />
          </Reveal>
        ) : null}

        {featured ? (
          <Reveal delay={0.08}>
            <Card card={featured} />
          </Reveal>
        ) : null}

        {rest.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
            {rest.map((card, index) => (
              <Reveal key={card.slug} className="h-full" delay={index * 0.06}>
                <Card card={card} />
              </Reveal>
            ))}
          </div>
        ) : null}

        {olderHref || newestHref ? (
          <div className="flex flex-wrap gap-3">
            {newestHref ? (
              <Link href={newestHref} className={OUTLINE_LINK}>
                Newest
              </Link>
            ) : null}
            {olderHref ? (
              <Link href={olderHref} className={OUTLINE_LINK}>
                Older pieces
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
