"use client";

import Image from "next/image";
import { useState } from "react";
import type { GradeCheck, GradeLabels, LiveGrade } from "@/lib/api/scan-card";

const CHIP = "inline-flex h-6.5 items-center rounded-full px-2.5 text-label-s whitespace-nowrap";

/** The rest of a ready grade: fixes, checks, and the measurements that arrived with it. */
export function ResultDetails({ grade }: { grade: LiveGrade }) {
  const { labels } = grade;
  const facts = [grade.website.length > 0, grade.nap.length > 0, grade.speed, grade.crawlers, grade.profile].some(
    Boolean,
  );

  return (
    <>
      {grade.fixes.length > 0 ? <Fixes grade={grade} /> : null}
      {grade.more.length > 0 ? <More grade={grade} /> : null}
      {grade.checks.length > 0 ? <Checks items={grade.checks} labels={labels} /> : null}
      {facts ? (
        <div className="grid gap-3 lg:grid-cols-2 lg:gap-5">
          {grade.website.length > 0 ? <Facts title={labels.yourWebsite} rows={grade.website} labels={labels} /> : null}
          {grade.nap.length > 0 ? <Facts title={labels.nap} rows={grade.nap} labels={labels} /> : null}
          {grade.speed ? (
            <article className="rounded-card-lg bg-surface p-5 lg:p-7">
              <h2 className="font-display text-headline-s text-fg">{labels.speed}</h2>
              <p className="pt-4 font-display text-[48px] leading-12 tracking-[-0.04em] text-fg">{grade.speed}s</p>
            </article>
          ) : null}
          {grade.crawlers ? (
            <article className="flex flex-col gap-4 rounded-card-lg bg-surface p-5 lg:p-7">
              <h2 className="font-display text-headline-s text-fg">{labels.crawlers}</h2>
              <StateChip state={grade.crawlers} labels={labels} />
            </article>
          ) : null}
          {grade.profile ? (
            <article className="rounded-card-lg bg-surface p-5 lg:p-7">
              <h2 className="font-display text-headline-s text-fg">{labels.profile}</h2>
              <p className="pt-3 text-body-m text-fg">{grade.profile}</p>
            </article>
          ) : null}
        </div>
      ) : null}
      {grade.map ? (
        <article className="rounded-card-lg bg-surface p-5 lg:p-7">
          <h2 className="font-display text-headline-s text-fg">{labels.maps}</h2>
          <p className="pt-3 text-body-m text-fg">{grade.map.sentence}</p>
          {grade.map.names.length > 0 ? (
            <ul className="flex flex-col pt-4">
              {grade.map.names.map((name, index) => (
                <li key={name} className="border-b border-line py-3.5 text-label-m text-fg last:border-b-0">
                  <span className="mr-3 text-muted">{index + 1}</span>
                  {name}
                </li>
              ))}
            </ul>
          ) : null}
        </article>
      ) : null}
      {grade.ai ? (
        <article className="rounded-card-lg bg-surface p-5 lg:p-7">
          <h2 className="font-display text-headline-s text-fg">{labels.ai}</h2>
          {grade.ai.lines.map((line) => (
            <p key={line} className="pt-3 text-body-m text-fg">
              {line}
            </p>
          ))}
          {grade.ai.namedInstead.length > 0 ? (
            <div className="pt-4">
              {grade.ai.namedInsteadLabel ? <p className="text-label-m text-fg">{grade.ai.namedInsteadLabel}</p> : null}
              <ul className="flex flex-col pt-2">
                {grade.ai.namedInstead.map((name) => (
                  <li key={name} className="border-b border-line py-3 text-body-m text-fg last:border-b-0">
                    {name}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </article>
      ) : null}
      {grade.forward ? (
        <article className="rounded-card-lg bg-surface p-5 lg:p-7">
          <a
            href={grade.forward.mailto}
            className="text-label-l text-fg underline underline-offset-2"
            data-track-event="forward_click"
            data-track-id="result_page_forward"
            data-track-location="result_page"
          >
            {grade.forward.label}
          </a>
          {grade.forward.helper ? <p className="pt-2 text-body-m text-muted">{grade.forward.helper}</p> : null}
        </article>
      ) : null}
      {grade.competitor ? (
        <article className="rounded-card-lg bg-surface p-5 lg:p-7">
          <h2 className="font-display text-headline-s text-fg">{labels.nearby}</h2>
          <div className="flex items-center gap-3.5 pt-5">
            <span
              className={`grid size-14 place-items-center rounded-2xl font-display text-[32px] leading-9 tracking-[-0.03em] text-ink ${letterTone(grade.competitor.letter)}`}
            >
              {grade.competitor.letter}
            </span>
            <div>
              <p className="text-label-m text-fg">{grade.competitor.name}</p>
              {grade.competitor.score ? (
                <p className="font-display text-headline-s text-fg">{grade.competitor.score}</p>
              ) : null}
            </div>
          </div>
        </article>
      ) : null}
    </>
  );
}

function Fixes({ grade }: { grade: LiveGrade }) {
  return (
    <article className="rounded-card-lg bg-surface p-5 lg:p-7">
      <h2 className="font-display text-headline-s text-fg">{grade.labels.yourFirstFixes}</h2>
      <ul className="flex flex-col gap-4 pt-5">
        {grade.fixes.map((item, index) => (
          <li key={item.title} className="flex flex-col items-center gap-3 lg:flex-row lg:items-stretch">
            <div className="flex w-full min-w-0 flex-1 flex-col gap-2 rounded-[20px] border border-line bg-surface p-4 lg:p-5">
              {item.why && grade.fixes.findIndex((row) => row.why === item.why) === index ? (
                <p className="text-label-s text-muted">{item.why}</p>
              ) : null}
              {item.open ? <p className="text-body-s text-muted">{item.open}</p> : null}
              <p className="text-label-l text-fg">{item.title}</p>
              {item.summary ? <p className="text-body-m text-fg">{item.summary}</p> : null}
              {item.area ? <p className="text-body-s text-muted">{item.area}</p> : null}
            </div>
            {item.fix ? (
              <>
                <span className="grid size-8 shrink-0 rotate-90 place-items-center self-center rounded-2xl bg-surface-subtle lg:rotate-0">
                  <Image src="/icons/arrow-right-ink.svg" alt="" width={16} height={16} />
                </span>
                <div className="flex w-full min-w-0 flex-1 flex-col gap-2 rounded-[20px] bg-chip-ok p-4 lg:p-5">
                  <p className="text-label-s text-ok">{grade.labels.fix}</p>
                  <p className="text-label-l text-fg">{item.fix}</p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {item.effort ? <span className="text-body-m text-fg">{item.effort}</span> : null}
                    {item.diy === null ? null : (
                      <span className={`${CHIP} bg-surface ${item.diy ? "text-ok" : "text-muted"}`}>
                        {item.diy ? grade.labels.yes : grade.labels.needsHelp}
                      </span>
                    )}
                  </div>
                </div>
              </>
            ) : null}
          </li>
        ))}
      </ul>
    </article>
  );
}

function More({ grade }: { grade: LiveGrade }) {
  return (
    <article className="rounded-card-lg bg-surface p-5 lg:p-7">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-headline-s text-fg">{grade.labels.more}</h2>
        <p className="text-body-m text-muted">{grade.labels.yourself}</p>
      </div>
      <ul className="pt-2">
        {grade.more.map((item) => (
          <li
            key={item.title}
            className="flex flex-col gap-2 border-b border-line py-3.5 last:border-b-0 lg:flex-row lg:items-center lg:justify-between"
          >
            <div className="min-w-0">
              {item.open ? <p className="text-body-s text-muted">{item.open}</p> : null}
              <p className="text-label-m text-fg">{item.title}</p>
            </div>
            <div className="flex items-center gap-4">
              {item.effort ? <span className="text-body-m text-fg">{item.effort}</span> : null}
              {item.diy === null ? null : (
                <span className={`${CHIP} ${item.diy ? "bg-chip-ok text-ok" : "bg-chip-neutral text-muted"}`}>
                  {item.diy ? grade.labels.yes : grade.labels.needsHelp}
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </article>
  );
}

function Checks({ items, labels }: { items: readonly GradeCheck[]; labels: GradeLabels }) {
  const [open, setOpen] = useState(false);
  const fails = items.filter((item) => item.state === "fail");
  const visible = open || fails.length === 0 ? items : fails;

  return (
    <article className="rounded-card-lg bg-surface p-5 lg:p-7">
      <h2 className="font-display text-headline-s text-fg">{labels.whatWeChecked}</h2>
      <div className="pt-2">
        {groupChecks(visible).map((group) => (
          <section key={group.area}>
            <h3 className="pt-5 text-label-m text-muted">{group.area}</h3>
            <ul>
              {group.items.map((item) => (
                <li
                  key={`${group.area}-${item.title}`}
                  className="flex items-start justify-between gap-4 border-b border-line py-3.5"
                >
                  <p className="text-label-m text-fg">{item.title}</p>
                  {item.locked && item.state === "fail" ? (
                    <p className="max-w-72 shrink-0 text-right text-body-s text-muted">{labels.needsWorkLocked}</p>
                  ) : (
                    <StateChip state={item.state} labels={labels} />
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {!open && fails.length > 0 && fails.length < items.length ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-5 inline-flex h-9 cursor-pointer items-center justify-center rounded-full border border-ink px-4 text-body-m text-fg"
        >
          {labels.showAll}
        </button>
      ) : null}
    </article>
  );
}

function Facts({ title, rows, labels }: { title: string; rows: LiveGrade["website"]; labels: GradeLabels }) {
  return (
    <article className="rounded-card-lg bg-surface p-5 lg:p-7">
      <h2 className="font-display text-headline-s text-fg">{title}</h2>
      <ul className="pt-2">
        {rows.map((row) => (
          <li
            key={row.label}
            className="flex items-center justify-between gap-4 border-b border-line py-3.5 last:border-b-0"
          >
            <span className="text-label-m text-fg">{row.label}</span>
            <StateChip state={row.state} labels={labels} />
          </li>
        ))}
      </ul>
    </article>
  );
}

function StateChip({ state, labels }: { state: string; labels: GradeLabels }) {
  const pass = state === "pass";
  const fail = state === "fail";
  const tone = pass ? "bg-chip-ok text-ok" : fail ? "bg-chip-warn text-chip-warn-text" : "bg-chip-neutral text-muted";
  const name = pass ? labels.passed : fail ? labels.needsWork : state === "not_measured" ? labels.notMeasured : state;
  return <span className={`${CHIP} ${tone}`}>{name}</span>;
}

function groupChecks(items: readonly GradeCheck[]) {
  const order: string[] = [];
  const grouped = new Map<string, GradeCheck[]>();
  for (const item of items) {
    const list = grouped.get(item.area);
    if (list) list.push(item);
    else {
      order.push(item.area);
      grouped.set(item.area, [item]);
    }
  }
  return order.flatMap((area) => {
    const rows = grouped.get(area);
    return rows ? [{ area, items: rows }] : [];
  });
}

function letterTone(letter: string): string {
  const name = letter.toLowerCase();
  if (name === "a" || name === "b" || name === "c" || name === "d" || name === "f") return `bg-grade-${name}`;
  return "bg-grade-c";
}
