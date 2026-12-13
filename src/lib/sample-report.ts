import { z } from "zod";
import { fillTemplate } from "@/lib/api/categories";

const text = z.string().nullable().optional();

const averageSchema = z
  .object({
    label: z
      .object({
        key: z.string(),
        params: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
      })
      .optional(),
    value: z.union([z.string(), z.number()]),
    below: z.boolean().optional(),
  })
  .passthrough();

const reportSchema = z
  .object({
    standard: text,
    measuredAt: text,
    grade: z
      .object({
        letter: z.string(),
        score: z.number(),
        average: averageSchema.nullable().optional(),
      })
      .passthrough(),
    areas: z.array(z.unknown()).optional(),
    fixes: z.array(z.unknown()).optional(),
    findings: z.array(z.unknown()).optional(),
  })
  .passthrough();

const areaSchema = z
  .object({
    name: z.string(),
    score: z.number().nullable().optional(),
  })
  .passthrough();

const fixSchema = z
  .object({
    text: z.string(),
    effort: text,
    diy: z.boolean().optional(),
  })
  .passthrough();

const findingSchema = z
  .object({
    title: z.string(),
    evidence: text,
    items: z.array(z.string()).optional(),
    fix: text,
    why: text,
  })
  .passthrough();

export type SampleEvidence = {
  source: string;
  value: string;
  differs?: boolean;
};

export type SampleFinding = {
  problem: string;
  detail: string;
  evidence?: readonly SampleEvidence[];
  fix: string;
  why: string;
  where?: string;
};

export type SampleFix = {
  fix: string;
  effort: string;
  yourself: boolean | null;
};

export type SampleArea = {
  name: string;
  score?: number;
  bar?: string;
  hint?: string;
};

export type SampleReportView = {
  letter: string;
  score: string;
  average: { label: string; value: string; mark: string; above: boolean } | null;
  scanned: string | null;
  areas: readonly SampleArea[];
  fixes: readonly SampleFix[];
  findings: readonly SampleFinding[];
};

function clean(value: string | null | undefined): string {
  return value?.trim() ?? "";
}

function shownScore(value: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value);
}

/** The sample card's bands. 70 and up is green, 50 and up is yellow, the rest is orange. */
const AREA_HINTS: Record<string, string> = {
  Findability: "site.scan.can_buyers_find_you_on_google",
  Credibility: "site.scan.do_your_reviews_listings_and_website",
  Experience: "site.scan.is_your_website_quick_easy_to",
  Evidence: "site.scan.does_your_website_show_proof_named",
  Reach: "site.scan.are_you_active_on_the_social",
};

function areaHint(name: string, entries: Record<string, string>): string {
  const key = AREA_HINTS[name];
  return key ? (entries[key]?.trim() ?? "") : "";
}

function barTone(score: number): string {
  if (score >= 70) return "bg-green";
  if (score >= 50) return "bg-grade-c";
  return "bg-grade-d";
}

function effortLabel(value: string): string {
  const text = value.trim();
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function scannedLine(standard: string, measuredAt: string): string | null {
  if (!standard || !measuredAt) return null;
  const date = new Date(measuredAt);
  if (Number.isNaN(date.getTime())) return null;
  const when = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Los_Angeles",
  }).format(date);
  return `Visigain Standard ${standard}, scanned ${when} PT.`;
}

function averageLine(
  average: z.infer<typeof averageSchema> | null | undefined,
  score: number,
  entries: Record<string, string>,
): SampleReportView["average"] {
  const key = average?.label?.key?.trim();
  const raw = average?.value;
  const value = typeof raw === "number" ? shownScore(raw) : clean(raw);
  if (!key || !value) return null;
  const params = Object.fromEntries(
    Object.entries(average?.label?.params ?? {}).map(([name, item]) => [name, String(item)]),
  );
  const template = entries[key]?.trim() || (key === "site.grade.average_label" ? "{city} {category} average" : "");
  const label = fillTemplate(template, params);
  if (!label) return null;
  const averageScore = Number(value);
  const below = average?.below === true;
  const mark = Number.isFinite(averageScore)
    ? `${shownScore(Math.abs(score - averageScore))} ${below ? "below" : "above"}`
    : "";
  return { label, value, mark, above: !below };
}

function evidenceRows(items: readonly string[] | undefined): SampleEvidence[] {
  if (!items) return [];
  return items.flatMap((item) => {
    const text = item.trim();
    if (!text) return [];
    const split = text.indexOf(": ");
    if (split === -1) return [{ source: text, value: "" }];
    return [{ source: text.slice(0, split), value: text.slice(split + 2) }];
  });
}

/** The sample page's cards, filled from `GET /sample-report`. Null when the grade itself is missing. */
export function sampleReportView(value: unknown, entries: Record<string, string>): SampleReportView | null {
  const parsed = reportSchema.safeParse(value);
  if (!parsed.success) return null;

  const letter = clean(parsed.data.grade.letter);
  if (!letter) return null;

  const areas: SampleArea[] = [];
  for (const item of parsed.data.areas ?? []) {
    const row = areaSchema.safeParse(item);
    if (!row.success) continue;
    const name = clean(row.data.name);
    if (!name) continue;
    const score = row.data.score ?? undefined;
    const hint = areaHint(name, entries);
    areas.push(score == null ? { name, hint } : { name, score, bar: barTone(score), hint });
  }

  const fixes: SampleFix[] = [];
  for (const item of parsed.data.fixes ?? []) {
    const row = fixSchema.safeParse(item);
    if (!row.success) continue;
    const fix = clean(row.data.text);
    if (!fix) continue;
    fixes.push({
      fix,
      effort: effortLabel(clean(row.data.effort)),
      yourself: row.data.diy ?? null,
    });
  }

  const findings: SampleFinding[] = [];
  for (const item of parsed.data.findings ?? []) {
    const row = findingSchema.safeParse(item);
    if (!row.success) continue;
    const problem = clean(row.data.title);
    if (!problem) continue;
    const evidence = evidenceRows(row.data.items);
    findings.push({
      problem,
      detail: clean(row.data.evidence),
      evidence: evidence.length > 0 ? evidence : undefined,
      fix: clean(row.data.fix),
      why: clean(row.data.why),
    });
  }

  return {
    letter,
    score: shownScore(parsed.data.grade.score),
    average: averageLine(parsed.data.grade.average, parsed.data.grade.score, entries),
    scanned: scannedLine(clean(parsed.data.standard), clean(parsed.data.measuredAt)),
    areas,
    fixes,
    findings,
  };
}
