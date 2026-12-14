"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { scanCardSchema, type LiveGrade } from "@/lib/api/scan-card";
import { ResultDetails } from "@/components/scan/result-details";
import { AreaScoresCard } from "@/components/home/hero/area-scores-card";
import { HeroSurface } from "@/components/home/hero/hero-surface";
import styles from "@/components/home/hero/hero.module.css";
import { PRIMARY_BUTTON } from "@/components/ui/button-styles";
import { BUY_REPORT, LOGIN } from "@/config/navigation";

const AREAS = [
  { name: "Findability", score: 74.5, bar: "bg-green" },
  { name: "Credibility", score: 86.2, bar: "bg-green" },
  { name: "Experience", score: 59.7, bar: "bg-grade-c" },
  { name: "Evidence", score: 71.7, bar: "bg-green" },
  { name: "Reach", score: 100, bar: "bg-green" },
] as const;

const EASE = [0, 0, 0.58, 1] as const;
const LINK = "cursor-pointer text-muted underline decoration-current decoration-1 underline-offset-2";

/**
 * Step 3. Without a token this is the grade drawn in the design.
 * With a token, the letter, score and areas are that grade.
 */
export function Result({
  website,
  live = null,
  token = null,
  reportLabel = null,
  opinion = null,
}: {
  website: string;
  live?: LiveGrade | null;
  token?: string | null;
  reportLabel?: string | null;
  opinion?: string | null;
}) {
  const reduceMotion = useReducedMotion();
  const areas = live
    ? live.areas.map((area) => ({
        name: area.name,
        label: area.label,
        width: Math.min(100, Math.max(0, area.score ?? 0)),
        bar: barTone(area.score),
        score: area.score,
      }))
    : AREAS.map((area) => ({
        name: area.name,
        label: String(area.score),
        width: area.score,
        bar: area.bar,
        score: area.score,
      }));
  const letter = live?.letter ?? "B";
  const score = live?.score ?? "75.9";

  return (
    <>
      <HeroSurface
        aria-labelledby="result-title"
        className="relative mx-2 mt-2 min-h-71.5 overflow-hidden rounded-panel-sm lg:mx-auto lg:mt-0 lg:h-103.5 lg:min-h-0 lg:overflow-visible lg:rounded-none"
        panelClassName="absolute inset-0 overflow-hidden rounded-panel-sm bg-ink lg:inset-x-4 lg:rounded-panel"
      >
        <div
          data-theme="dark"
          className="relative z-10 px-4 pt-26.5 pb-12 lg:mx-auto lg:w-full lg:max-w-360 lg:px-30 lg:pt-40 lg:pb-0"
        >
          <div className="flex max-w-200 flex-col gap-4">
            <h1 id="result-title" className="font-display text-display-s text-fg lg:text-display-m">
              {live?.headline ?? `Free Visibility Grade: ${website}`}
            </h1>
            <p className="text-body-l text-muted">
              {live?.note ?? "Measured on the free part of our standard only. Not comparable with a full-report grade."}
            </p>
          </div>
        </div>
      </HeroSurface>

      <section className="bg-bg px-5 pt-8 pb-16 lg:px-30 lg:pt-16 lg:pb-35">
        <div className="mx-auto flex w-full max-w-300 flex-col gap-3 lg:gap-5">
          {live ? null : <Walkthrough website={website} />}
          <div className="grid w-full gap-3 lg:grid-cols-2 lg:gap-5">
            <article className="flex w-full max-w-300 flex-col justify-between rounded-card-lg bg-surface p-5 lg:min-h-105.5 lg:max-w-147.5 lg:p-7">
              <div className="flex flex-col gap-5">
                <h2 className="font-display text-headline-s text-fg">Visibility Grade</h2>
                <div className="flex items-center gap-3.5">
                  <span
                    className={`grid size-hero place-items-center rounded-2xl font-display text-[48px] leading-none tracking-[-0.03em] text-ink ${letterTone(letter)}`}
                  >
                    {letter}
                  </span>
                  <div>
                    <p className="text-body-s text-fg">Grade</p>
                    <p className="font-display text-[48px] leading-12 tracking-[-0.04em] text-fg">{score}</p>
                  </div>
                </div>
                {live ? (
                  live.categoryLine ? (
                    <p className="text-body-m text-muted">{live.categoryLine}</p>
                  ) : null
                ) : (
                  <p className="text-body-m text-muted">Category: Med spa</p>
                )}
                {live?.average ? (
                  <div className="flex flex-wrap items-end gap-2">
                    <p className="flex items-baseline gap-2">
                      <span className="text-body-m text-muted">{live.average.label}</span>
                      <span className="font-display text-headline-s text-fg">{live.average.value}</span>
                    </p>
                    {live.average.mark ? (
                      <span
                        className={`inline-flex h-6.5 items-center rounded-full px-2.5 text-label-s ${
                          live.average.above ? "bg-chip-ok text-ok" : "bg-chip-warn text-chip-warn-text"
                        }`}
                      >
                        {live.average.mark}
                      </span>
                    ) : null}
                  </div>
                ) : null}
                <div className="rounded-xl bg-surface-subtle px-3.5 py-3">
                  {live ? (
                    <DirectoryLine initial={live.directory} ready={live.directoryReady} token={token} />
                  ) : (
                    <>
                      <p className="text-body-m text-fg">Directory count: coming soon</p>
                      <p className="text-body-s text-muted">
                        It appears here once you open the link in the email we sent you.
                      </p>
                    </>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-1 pt-6 text-body-s text-muted">
                {live ? (
                  live.measured ? (
                    <p>{live.measured}</p>
                  ) : null
                ) : (
                  <p>Visigain Standard 1.9.0, scanned Oct 8, 2026, 1:06 AM PT.</p>
                )}
                <p>
                  {live && opinion
                    ? opinion
                    : "The Visibility Grade is an opinion produced by an automated engine applying Visigain’s standard to publicly available information as of the scan date."}
                </p>
                <p>
                  By using this page you agree to our{" "}
                  <Link href="/terms" className={LINK}>
                    Terms of Service
                  </Link>{" "}
                  (including arbitration) and{" "}
                  <Link href="/privacy" className={LINK}>
                    Privacy Policy
                  </Link>
                  .
                </p>
              </div>
            </article>
            <article className="w-full max-w-300 rounded-card-lg bg-surface p-5 lg:max-w-147.5 lg:p-7">
              <h2 className="font-display text-headline-s text-fg">By area</h2>
              <p className="mt-1 text-body-m text-muted">Your score in each area, out of 100</p>
              <ul className="flex flex-col gap-5 pt-6">
                {areas.map((area) => (
                  <li key={area.name} className="flex flex-col gap-2">
                    <div className="flex justify-between text-label-m text-fg">
                      <span>{area.name}</span>
                      <span>{area.label}</span>
                    </div>
                    <div className={`h-3 overflow-hidden rounded-full ${styles.track}`}>
                      <motion.div
                        className={`h-full rounded-full ${area.bar}`}
                        initial={reduceMotion ? false : { width: 0 }}
                        whileInView={{ width: `${area.width}%` }}
                        viewport={{ once: true }}
                        transition={reduceMotion ? { duration: 0 } : { duration: 0.7, ease: EASE }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </article>
          </div>

          {live ? <ResultDetails grade={live} /> : null}
          <ReportOffer
            label={live ? (reportLabel ?? "Get the Full Report") : "Get the Full Report"}
            locked={live?.lockedFixes ?? null}
            areas={areas}
          />
        </div>
      </section>
    </>
  );
}

function DirectoryLine({ initial, ready, token }: { initial: string; ready: boolean; token: string | null }) {
  const [text, setText] = useState(initial);
  const [done, setDone] = useState(ready);

  useEffect(() => {
    if (!token || done) return;
    let stopped = false;

    const timer = window.setInterval(() => {
      void fetch(`/api/v1/scans/${encodeURIComponent(token)}`, { headers: { accept: "application/json" } })
        .then((response) => (response.ok ? response.json() : null))
        .then((body) => {
          if (stopped) return;
          const parsed = scanCardSchema.safeParse(body);
          if (!parsed.success) return;
          setText(parsed.data.directory);
          if (parsed.data.directoryReady) setDone(true);
        });
    }, 60_000);

    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [done, token]);

  return <p className="text-body-m text-fg">{text}</p>;
}

function letterTone(letter: string): string {
  const name = letter.toLowerCase();
  if (name === "a" || name === "b" || name === "c" || name === "d" || name === "f") return `bg-grade-${name}`;
  return "bg-grade-c";
}

function barTone(score: number | null): string {
  if (score === null || score < 50) return "bg-grade-f";
  if (score >= 80) return "bg-grade-a";
  if (score >= 70) return "bg-grade-b";
  if (score >= 60) return "bg-grade-c";
  return "bg-grade-d";
}

function Walkthrough({ website }: { website: string }) {
  return (
    <article className="flex w-full max-w-300 flex-col gap-4 rounded-card-lg bg-surface p-4 lg:flex-row lg:items-center lg:gap-10 lg:p-7">
      <div className="relative h-45 w-full shrink-0 overflow-hidden rounded-[20px] lg:h-108 lg:w-3xl">
        <Image
          src="/images/scan/walkthrough.png"
          alt=""
          fill
          sizes="(min-width: 64rem) 768px, 100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-ink/65" />
        <Image
          src="/images/scan/play.svg"
          alt=""
          width={128}
          height={128}
          className="absolute top-[calc(50%-56px)] left-[calc(50%-64px)] origin-[64px_56px] scale-[0.42] lg:scale-100"
        />
        <p className="absolute top-3 right-3 rounded-full bg-ink px-2.5 py-1 text-label-s text-surface lg:top-5 lg:right-5">
          3 min
        </p>
        <div className="absolute right-3 bottom-3 left-3 flex items-center gap-3 lg:right-5 lg:bottom-5 lg:left-5">
          <span className="text-label-s text-surface">0:00</span>
          <span className="h-1 flex-1 rounded-full bg-surface" />
          <span className="text-label-s text-surface">3:42</span>
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <span className="inline-flex h-6 w-fit items-center rounded-full bg-grade-b px-2.5 text-label-s text-ink">
          Recorded for you
        </span>
        <h2 className="font-display text-headline-m text-fg">Your grade, walked through</h2>
        <p className="text-body-l text-muted">
          We recorded a short video for {website}: what your grade means and which fixes move it the most.
        </p>
        <p className="text-body-s text-faint">3 min · Recorded Oct 9, 2026</p>
      </div>
    </article>
  );
}

/** The closing offer: the same dotted field and product window as the home CTA, with the sample area card over it. */
function ReportOffer({
  label,
  locked = null,
  areas,
}: {
  label: string;
  locked?: string | null;
  areas: readonly { name: string; label: string; width: number; bar: string; score: number | null }[];
}) {
  return (
    <HeroSurface
      markHero={false}
      aria-labelledby="result-upsell"
      className="relative mt-7 overflow-hidden rounded-panel lg:mt-15"
      panelClassName="absolute inset-0 overflow-hidden bg-ink"
    >
      <div
        data-theme="dark"
        className="relative z-10 flex flex-col items-center px-5 pt-10 text-center lg:px-0 lg:pt-20"
      >
        <h2 id="result-upsell" className="font-display text-headline-m text-fg lg:w-190 lg:text-headline-l">
          Every finding, with the exact fix
        </h2>
        {locked ? <p className="mt-4 max-w-160 text-body-l text-muted">{locked}</p> : null}
        <Link href={BUY_REPORT} className={`${PRIMARY_BUTTON} mt-6 h-12 px-6 lg:mt-11`}>
          {label}
        </Link>
        <p className="mt-4 max-w-160 text-body-m text-faint">
          Or{" "}
          <Link
            href={LOGIN.href}
            className="cursor-pointer text-faint underline decoration-current decoration-1 underline-offset-2"
          >
            create a free account
          </Link>{" "}
          with the email you used here: this grade will be waiting in your dashboard.
        </p>
      </div>
      <div className="relative mt-8 h-75 overflow-hidden lg:mx-auto lg:mt-16 lg:h-126 lg:w-250">
        <div className="absolute top-0 left-4 w-250 origin-top-left scale-50 lg:left-0 lg:scale-100">
          <div data-theme="light" className="overflow-hidden rounded-card border border-line bg-surface shadow-window">
            <div className="flex h-11 items-center justify-between border-b border-line bg-surface-subtle px-4">
              <Image src="/images/hero/browser-dots.svg" alt="" width={52} height={12} />
              <span className="rounded-lg border border-line bg-surface px-4 py-1.5 text-label-s text-muted">
                app.visigain.com
              </span>
              <span className="w-13" />
            </div>
            <div className="h-149.5 overflow-hidden">
              <Image src="/images/cta/rank-tracking.webp" alt="" width={2000} height={2660} className="w-full" />
            </div>
          </div>
        </div>
        <div className="absolute top-33 left-167.5 hidden lg:block">
          <AreaScoresCard
            areas={areas.map((area) => ({
              name: area.name,
              score: area.score ?? undefined,
              bar: area.bar,
              label: area.label,
            }))}
          />
        </div>
      </div>
    </HeroSurface>
  );
}
