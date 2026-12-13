import "server-only";

import { z } from "zod";
import { backendFetch } from "./backend-fetch";
import { fillTemplate } from "./categories";
import type { LiveGrade, ScanCard } from "./scan-card";
import { wording, wordingEntries, wordingSentence } from "./wording";

const TIMEOUT_MS = 8_000;

const scanSchema = z
  .object({
    status: z.string(),
    slow: z.boolean().optional(),
    phase: z.string().nullable().optional(),
    queue: z
      .object({
        position: z.number().nullable().optional(),
        estimatedStartAt: z.string().nullable().optional(),
      })
      .passthrough()
      .nullable()
      .optional(),
    startsBy: z.string().nullable().optional(),
    busy: z.object({ gradeWithinHours: z.number().optional() }).passthrough().nullable().optional(),
    lead: z
      .object({
        name: z.string().nullable().optional(),
        domain: z.string().nullable().optional(),
        category: z.string().nullable().optional(),
      })
      .nullable()
      .optional(),
    grade: z
      .object({
        standard: z.string().optional(),
        measuredAt: z.string().optional(),
        business: z
          .object({
            name: z.string().nullable().optional(),
            domain: z.string().nullable().optional(),
          })
          .optional(),
        grade: z
          .object({
            letter: z.string(),
            score: z.number(),
          })
          .passthrough()
          .optional(),
        areas: z.array(z.object({ name: z.string(), score: z.number().nullable().optional() })).optional(),
        summary: z.unknown().optional(),
      })
      .passthrough()
      .nullable()
      .optional(),
    directoryCount: z
      .object({
        ready: z.boolean(),
        text: z
          .object({
            key: z.string(),
            params: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
          })
          .nullable()
          .optional(),
      })
      .nullable()
      .optional(),
    failure: z
      .object({
        code: z.string().optional(),
        message_key: z.string().optional(),
      })
      .nullable()
      .optional(),
  })
  .passthrough();

export type Scan = z.infer<typeof scanSchema>;
type Loaded = { status: "ok"; scan: Scan } | { status: "http"; httpStatus: number; body: unknown };

async function loadScan(token: string): Promise<Loaded> {
  const response = await backendFetch(`/api/v1/scans/${encodeURIComponent(token)}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) return { status: "http", httpStatus: response.status, body };

  const parsed = scanSchema.safeParse(body);

  return parsed.success ? { status: "ok", scan: parsed.data } : { status: "http", httpStatus: response.status, body };
}

const STOPPED = new Set(["ready", "held", "delayed", "failed", "unknown"]);

function leadName(scan: Scan): string {
  return scan.lead?.name || scan.grade?.business?.name || scan.lead?.domain || scan.grade?.business?.domain || "";
}

function directoryLine(scan: Scan, entries: Record<string, string>): { text: string; ready: boolean } {
  const checking = wording(
    entries,
    "site.scan.directory_count.checking",
    "Directory count: being checked now. Refresh this page in a few minutes.",
  );
  const block = scan.directoryCount;
  const template = block?.text;

  if (!template) return { text: checking, ready: false };

  const params = Object.fromEntries(
    Object.entries(template.params ?? {}).map(([key, value]) => [key, shownParam(value)]),
  );
  const text = fillTemplate(wording(entries, template.key, ""), params);

  return { text: text || checking, ready: block.ready };
}

function waitingMessage(scan: Scan, entries: Record<string, string>, failureDetail: string): string {
  const waiting = wording(entries, "site.scan.waiting_for_a_free_measuring_slot", "Getting your check started…");

  if (scan.status === "failed") {
    if (!failureDetail) return wording(entries, "site.scan.we_couldn_t_grade_it", "We couldn't grade it.");
    return fillTemplate(
      wording(entries, "site.scan.we_couldn_t_grade_it_failure_text", "We couldn't grade it: {failure_text}"),
      {
        failure_text: failureDetail,
      },
    );
  }

  if (scan.status === "held" || scan.status === "delayed") {
    return wording(
      entries,
      "site.scan.not_available_yet_a_person_needs",
      "Not available yet. We'll email you as soon as it's ready.",
    );
  }

  if (scan.slow) {
    return wording(
      entries,
      "site.scan.it_s_taking_longer_than_usual",
      "It's taking longer than usual. We'll email you as soon as the grade is ready.",
    );
  }

  if (scan.busy) {
    return wording(
      entries,
      "site.scan.the_free_scan_is_busy_right",
      "The free scan is busy right now. Please try again in a little while.",
    );
  }

  return waiting;
}

export type ScanRead = ScanCard | { httpStatus: number; body: unknown };

/** The waiting card. `ready` means the result page can show the grade. */
const PHASES = ["collect", "evaluate", "score"] as const;

const PHASE_LABELS = [
  ["site.scan.your_website", "Your website"],
  ["site.home.your_google_listing_and_maps", "Your Google listing and maps"],
  ["site.home_brand.ai_assistants", "AI assistants"],
] as const;

/** The measuring steps, started at once, and how far the bar is through them. */
export function waitingParts(
  scan: Scan,
  entries: Record<string, string>,
): Pick<ScanCard, "progress" | "steps" | "queue"> {
  const phase = PHASES.indexOf(scan.phase as (typeof PHASES)[number]);
  const measuring = scan.status === "running" && phase >= 0;
  const active = scan.status === "unknown" || scan.status === "running";
  const current = measuring ? phase : 0;

  return {
    progress: measuring ? Math.round(((phase + 1) / PHASES.length) * 100) : 0,
    steps: active
      ? PHASE_LABELS.map(([key, fallback], index) => ({
          label: wording(entries, key, fallback),
          state: index < current ? "done" : index === current ? "current" : "upcoming",
        }))
      : [],
    queue: null,
  };
}

export async function scanCard(token: string): Promise<ScanRead> {
  const [loaded, site, common] = await Promise.all([loadScan(token), wordingEntries("site"), wordingEntries("common")]);
  const entries = { ...site, ...common };

  if (loaded.status === "http") return { httpStatus: loaded.httpStatus, body: loaded.body };

  const scan = loaded.scan;
  const name = leadName(scan);
  const readable = scan.status === "ready" && Boolean(scan.grade?.grade);
  const directory = directoryLine(scan, entries);
  const failureKey = scan.failure?.message_key ?? "";
  const failureDetail = failureKey
    ? failureKey.startsWith("site.")
      ? wording(entries, failureKey, "")
      : await wordingSentence(failureKey, "")
    : "";

  return {
    name,
    title: name
      ? fillTemplate(wording(entries, "site.scan.grading", "Grading {domain}"), { domain: name })
      : wording(entries, "site.scan.waiting_for_a_free_measuring_slot", "Getting your check started…"),
    message: readable
      ? wording(entries, "site.scan.waiting_for_a_free_measuring_slot", "Getting your check started…")
      : waitingMessage(scan, entries, failureDetail),
    ready: readable,
    polling: !STOPPED.has(scan.status),
    waitMs: scan.startsBy ? 300_000 : 30_000,
    directory: directory.text,
    directoryReady: directory.ready,
    ...waitingParts(scan, entries),
  };
}

function scoreLabel(score: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(score);
}

function shownParam(value: string | number): string {
  if (typeof value === "number") return String(value);
  if (!/^\d{4}-\d{2}-\d{2}T/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "America/Los_Angeles" }).format(date);
}

function fillSlots(template: string, params: Record<string, string>): string {
  return fillTemplate(template, params).replace(/\[(\w+)\]/g, (match, key: string) => params[key] ?? match);
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function slotValue(value: unknown): string {
  if (typeof value === "number") return shownParam(value);
  return text(value);
}

const looseRecord = z.record(z.string(), z.unknown());

function record(value: unknown): Record<string, unknown> | null {
  if (Array.isArray(value)) return null;
  const parsed = looseRecord.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function effortLabel(value: string): string {
  if (value === "low" || value === "medium" || value === "high")
    return value.slice(0, 1).toUpperCase() + value.slice(1);
  return value;
}

const WEBSITE_LABEL: Record<string, string> = {
  https: "HTTPS",
  phoneLayout: "Phone layout",
  title: "Page title",
  description: "Description",
  schema: "Structured data",
  sitemap: "Sitemap",
  booking: "Booking",
  prices: "Prices",
  llmsTxt: "llms.txt",
};

function factLabel(key: string, labels: Record<string, string>): string {
  return labels[key] ?? key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase());
}

function whyLabel(why: string, labels: { biggest: string; easiest: string; more: string }): string {
  if (why === "biggest") return labels.biggest;
  if (why === "easiest") return labels.easiest;
  if (why === "next") return labels.more;
  return "";
}

/** The grade for the result page. Null until the scan is ready and readable. */
export async function readyGrade(token: string): Promise<LiveGrade | null> {
  const loaded = await loadScan(token);

  if (loaded.status !== "ok" || loaded.scan.status !== "ready" || !loaded.scan.grade?.grade) return null;

  return gradeView(loaded.scan, await wordingEntries("site"));
}

export function gradeView(scan: Scan, entries: Record<string, string>): LiveGrade | null {
  const grade = scan.grade;
  if (!grade?.grade) return null;

  const name = leadName(scan);
  const directory = directoryLine(scan, entries);
  const measuredAt = grade.measuredAt ? new Date(grade.measuredAt) : null;
  const measured =
    measuredAt && !Number.isNaN(measuredAt.getTime())
      ? new Intl.DateTimeFormat("en-US", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "America/Los_Angeles",
        }).format(measuredAt)
      : null;
  const category = scan.lead?.category;
  const notMeasured = wording(entries, "site.scan.not_measured", "Not measured");
  const labels = gradeLabels(entries);
  const letter = grade.grade.letter;
  const score = grade.grade.score;
  const shown = shownFixes(scan, labels, entries);
  const shownTitles = new Set(shown.map((item) => item.title));

  return {
    name,
    domain: grade.business?.domain || scan.lead?.domain || "",
    headline: name
      ? fillTemplate(wording(entries, "site.scan.free_visibility_grade", "Free Visibility Grade: {domain}"), {
          domain: name,
        })
      : "Free Visibility Grade",
    note: wording(
      entries,
      "site.scan.measured_on_the_free_part_of",
      "Your free grade covers part of our checks. The Full Report checks everything, so your full grade can be higher or lower.",
    ),
    categoryLine: category
      ? fillTemplate(wording(entries, "site.scan.category_category", "Category: {category}"), { category })
      : null,
    letter,
    score: scoreLabel(score),
    average: readAverage(scan, score, entries),
    areas: (grade.areas ?? []).map((area) => {
      const score = typeof area.score === "number" && area.score > 0 ? area.score : null;
      return {
        name: area.name,
        score,
        label: score == null ? notMeasured : scoreLabel(score),
      };
    }),
    directory: directory.text,
    directoryReady: directory.ready,
    measured: grade.standard && measured ? `Visigain Standard ${grade.standard}, scanned ${measured}.` : null,
    fixes: shown,
    more: readMore(scan, entries).filter((item) => !shownTitles.has(item.title)),
    checks: readChecks(scan),
    website: readFacts(scan.website, WEBSITE_LABEL),
    nap: readFacts(scan.napMatch, {
      name: "Name",
      address: wording(entries, "site.free_tools.item_address", "Address"),
      phone: wording(entries, "site.free_tools.item_phone", "Phone number"),
    }),
    crawlers: text(record(scan.aiCrawlers)?.state) || null,
    speed: readSpeed(scan.pageSpeed),
    profile: readProfile(scan.profileCompleteness, entries),
    map: readMap(scan.mapRank, entries),
    ai: readAi(scan.aiSample, entries),
    forward: readForward(scan.forward, entries),
    competitor: readCompetitor(scan.competitor),
    lockedFixes: lockedLine(scan.lockedFixCount, entries),
    labels,
  };
}

function gradeLabels(entries: Record<string, string>) {
  return {
    passed: wording(entries, "site.scan.passed", "Passed"),
    needsWork: wording(entries, "site.scan.needs_work", "Needs work"),
    needsWorkLocked: wording(
      entries,
      "site.scan.needs_work_the_fix_is_in",
      "Needs work (the fix is in the Full Report)",
    ),
    notMeasured: wording(entries, "site.scan.not_measured", "Not measured"),
    whatWeChecked: wording(entries, "site.scan.what_we_checked", "What we checked"),
    showAll: wording(entries, "site.scan.show_all_checks", "Show all checks"),
    yourFirstFixes: wording(entries, "site.scan.your_first_fixes", "Your first fixes"),
    biggest: wording(entries, "site.scan.your_biggest_finding", "Your biggest finding"),
    easiest: wording(entries, "site.scan.your_easiest_win", "Your easiest win"),
    more: wording(entries, "site.scan.more_to_look_at", "More to look at"),
    yourself: wording(entries, "site.scan.can_you_fix_it_yourself", "Can you fix it yourself?"),
    yes: "Yes",
    needsHelp: "Usually needs help",
    yourWebsite: wording(entries, "site.scan.your_website", "Your website"),
    nap: "Name, address and phone",
    speed: "Page speed",
    crawlers: wording(entries, "site.free_tools.crawlers_title", "Can AI assistants read your website?"),
    profile: wording(entries, "site.free_tools.profile_title", "Is your Google Business Profile complete?"),
    maps: wording(entries, "site.scan.you_vs_the_top_3_on", "You vs the top 3 on Google Maps"),
    ai: wording(entries, "site.scan.what_ai_sees", "What AI sees"),
    nearby: wording(entries, "site.scan.a_business_near_you", "A business near you"),
    problem: "Problem",
    fix: "Fix",
  };
}

function readAverage(scan: Scan, score: number, entries: Record<string, string>) {
  const average = record(record(scan.grade)?.grade)?.average;
  const block = record(average);
  const label = record(block?.label);
  const key = text(label?.key);
  if (!block || !key) return null;
  const params = record(label?.params) ?? {};
  const filled = Object.fromEntries(Object.entries(params).map(([name, value]) => [name, slotValue(value)]));
  const value = text(block.value) || (typeof block.value === "number" ? scoreLabel(block.value) : "");
  if (!value) return null;
  const averageScore = Number(value);
  const below = block.below === true;
  const mark = Number.isNaN(averageScore)
    ? null
    : `${scoreLabel(Math.abs(score - averageScore))} ${below ? "below" : "above"}`;
  return {
    label: fillTemplate(
      wording(entries, key, key === "site.grade.average_label" ? "{city} {category} average" : ""),
      filled,
    ),
    value,
    mark,
    above: !below,
  };
}

function actionHeading(
  row: Record<string, unknown>,
  entries: Record<string, string>,
): { open: string; title: string } | null {
  const heading = record(row.heading);
  const en = text(heading?.en);
  const open = text(record(heading?.open)?.en);
  if (en && open) return { open, title: en };
  if (en) return { open: "", title: en };
  if (open) return { open: "", title: open };
  const raw = text(row.title);
  if (!raw) return null;
  return {
    open: "",
    title: fillSlots(wording(entries, "site.scan.needs_work_6aa8", "Needs work: [check]"), { check: raw }),
  };
}

function shownFixes(scan: Scan, labels: ReturnType<typeof gradeLabels>, entries: Record<string, string>) {
  const rows = Array.isArray(scan.fixesShown) ? scan.fixesShown : [];
  const fixes = rows.flatMap((item) => {
    const row = record(item);
    if (!row) return [];
    const heading = actionHeading(row, entries);
    if (!heading) return [];
    return [
      {
        open: heading.open,
        title: heading.title,
        area: text(row.area),
        why: whyLabel(text(row.why), labels),
        fix: text(row.fix),
        summary: "",
        effort: effortLabel(text(row.effort)),
        diy: typeof row.diy === "boolean" ? row.diy : null,
      },
    ];
  });
  const titles = new Set(fixes.map((item) => item.title));
  const summary = record(record(scan.grade)?.summary);
  for (const [why, key] of [
    ["biggest", "biggest"],
    ["easiest", "easyWin"],
  ] as const) {
    const row = record(summary?.[key]);
    if (!row) continue;
    const heading = actionHeading(row, entries);
    if (!heading || titles.has(heading.title)) continue;
    fixes.push({
      open: heading.open,
      title: heading.title,
      area: "",
      why: whyLabel(why === "biggest" ? "biggest" : "easiest", labels),
      fix: text(row.fix),
      summary: text(row.summary),
      effort: "",
      diy: null,
    });
  }
  return fixes;
}

function readMore(scan: Scan, entries: Record<string, string>) {
  const summary = record(record(scan.grade)?.summary);
  const rows = Array.isArray(summary?.more) ? summary.more : [];
  return rows.flatMap((item) => {
    const row = record(item);
    if (!row) return [];
    const heading = actionHeading(row, entries);
    if (!heading) return [];
    return [
      {
        open: heading.open,
        title: heading.title,
        effort: effortLabel(text(row.effort)),
        diy: typeof row.diy === "boolean" ? row.diy : null,
      },
    ];
  });
}

function readChecks(scan: Scan) {
  const rows = Array.isArray(scan.checklist) ? scan.checklist : [];
  return rows.flatMap((item) => {
    const row = record(item);
    const title = text(row?.title);
    const area = text(row?.area);
    const state = text(row?.state);
    if (!title || !area || !state) return [];
    return [{ title, area, state, locked: row?.locked === true }];
  });
}

function readFacts(value: unknown, labels: Record<string, string>) {
  const row = record(value);
  if (!row) return [];
  return Object.entries(row).flatMap(([key, state]) => {
    const name = text(state);
    if (!name) return [];
    return [{ label: factLabel(key, labels), state: name }];
  });
}

function readSpeed(value: unknown): string | null {
  const seconds = record(value)?.loadTimeSeconds;
  return typeof seconds === "number" ? scoreLabel(seconds) : null;
}

function readProfile(value: unknown, entries: Record<string, string>): string | null {
  const row = record(value);
  const present = row?.present;
  const checked = row?.checked;
  if (typeof present !== "number" || typeof checked !== "number") return null;
  return fillSlots(wording(entries, "site.free_tools.completeness", "[present] of [checked] items present"), {
    present: String(present),
    checked: String(checked),
  });
}

function readMap(value: unknown, entries: Record<string, string>) {
  const row = record(value);
  const term = text(row?.term);
  if (!term) return null;
  const position = typeof row?.position === "number" ? row.position : null;
  const sentence =
    position === null
      ? fillSlots(
          wording(
            entries,
            "site.scan.in_one_google_maps_search_near",
            "In one Google Maps search near your business, you are not in the first 20 results for “[term]”.",
          ),
          { term },
        )
      : fillSlots(
          wording(
            entries,
            "site.scan.in_one_google_maps_search_near_4004",
            "In one Google Maps search near your business, you are number [position] for “[term]”.",
          ),
          { term, position: String(position) },
        );
  const names = Array.isArray(row?.top3)
    ? row.top3.flatMap((item) => {
        if (typeof item === "string" && item.trim()) return [item.trim()];
        const name = text(record(item)?.name) || text(record(item)?.title);
        return name ? [name] : [];
      })
    : [];
  return { sentence, names };
}

function readAi(value: unknown, entries: Record<string, string>) {
  if (typeof value === "string" && value.trim()) {
    return { lines: [value.trim()], namedInsteadLabel: null, namedInstead: [] };
  }

  const row = record(value);
  if (!row) return null;

  const assistants = Array.isArray(row.assistants) ? row.assistants : [];
  const lines = assistants.flatMap((item) => {
    const entry = record(item);
    const label = text(entry?.label) || text(item);
    if (!label || typeof entry?.named !== "boolean") return [];

    return [
      fillSlots(
        wording(
          entries,
          entry.named ? "site.scan.named_you" : "site.scan.did_not_name_you",
          entry.named ? "[assistant] named you." : "[assistant] did not name you.",
        ),
        { assistant: label },
      ),
    ];
  });
  const question = text(row.question);
  if (question) lines.unshift(question);
  const answer = text(row.answer) || text(row.text);
  if (answer) lines.push(answer);

  const namedInstead = Array.isArray(row.namedInstead)
    ? row.namedInstead.map((item) => text(item)).filter(Boolean)
    : [];

  if (lines.length === 0 && namedInstead.length === 0) return null;

  return {
    lines,
    namedInsteadLabel: namedInstead.length ? wording(entries, "site.scan.named_instead", "Named instead:") : null,
    namedInstead,
  };
}

function readForward(value: unknown, entries: Record<string, string>) {
  const row = record(value);
  const mailto = text(row?.mailto);
  const labelKey = text(row?.label);
  if (!row || !mailto || !labelKey) return null;

  const label = wording(entries, labelKey, "");
  if (!label) return null;

  const helperKey = text(row.helper);
  const helper = helperKey ? wording(entries, helperKey, "") : "";

  return { label, helper: helper || null, mailto };
}

function readCompetitor(value: unknown) {
  const row = record(value);
  const name = text(row?.name);
  const letter = text(row?.grade);
  if (!name || !letter) return null;
  const score = typeof row?.score === "number" ? scoreLabel(row.score) : "";
  return { name, letter, score };
}

function lockedLine(value: unknown, entries: Record<string, string>): string | null {
  if (typeof value !== "number" || value < 1) return null;
  if (value === 1)
    return wording(
      entries,
      "site.scan.1_more_fix_with_its_evidence",
      "1 more fix, with its evidence, in the Full Report",
    );
  return fillSlots(
    wording(
      entries,
      "site.scan.more_fixes_in_order_with_evidence",
      "[n] more fixes, in order, with evidence, in the Full Report",
    ),
    { n: String(value) },
  );
}
