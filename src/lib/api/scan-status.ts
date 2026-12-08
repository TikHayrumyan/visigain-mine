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
            name: z.string().optional(),
            domain: z.string().nullable().optional(),
          })
          .optional(),
        grade: z
          .object({
            letter: z.string(),
            score: z.number(),
          })
          .optional(),
        areas: z.array(z.object({ name: z.string(), score: z.number().nullable().optional() })).optional(),
      })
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

const apiErrorSchema = z
  .object({
    error: z
      .object({
        code: z.string().optional(),
        message_key: z.string().optional(),
      })
      .optional(),
  })
  .passthrough();

type Scan = z.infer<typeof scanSchema>;
type ScanFailure = { status: "error"; httpStatus: number; code: string; messageKey: string; detail: string };
type Loaded = { status: "ok"; scan: Scan } | { status: "missing" } | ScanFailure;

function failure(httpStatus: number, code: string, messageKey = "", detail = ""): ScanFailure {
  return { status: "error", httpStatus, code, messageKey, detail };
}

async function loadScan(token: string): Promise<Loaded> {
  try {
    const response = await backendFetch(`/api/v1/scans/${encodeURIComponent(token)}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (response.status === 404) return { status: "missing" };

    if (!response.ok) {
      const body = apiErrorSchema.safeParse(await response.json().catch(() => null));
      const error = body.success ? body.data.error : undefined;

      return failure(response.status, error?.code ?? "", error?.message_key ?? "");
    }

    const parsed = scanSchema.safeParse(await response.json());

    if (!parsed.success) {
      const detail = parsed.error.issues
        .slice(0, 8)
        .map((issue) => issue.path.join("."))
        .filter((path) => path.length > 0)
        .join(", ");

      return failure(502, "invalid_response", "", detail);
    }

    return { status: "ok", scan: parsed.data };
  } catch (error) {
    const missingKey = error instanceof Error && error.message === "FRONTEND_FORWARD_KEY is not set";

    return failure(503, missingKey ? "not_signed" : "unavailable");
  }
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

  const params = Object.fromEntries(Object.entries(template.params ?? {}).map(([key, value]) => [key, String(value)]));
  const text = fillTemplate(wording(entries, template.key, ""), params);

  return { text: text || checking, ready: block.ready };
}

function stoppedCard(entries: Record<string, string>): ScanCard {
  const message = wording(entries, "site.scan.we_couldn_t_grade_it", "We couldn't grade it.");

  return {
    name: "",
    title: message,
    message,
    ready: false,
    polling: false,
    waitMs: 30_000,
    directory: "",
    directoryReady: false,
  };
}

function waitingMessage(scan: Scan, entries: Record<string, string>, failureDetail: string): string {
  const waiting = wording(entries, "site.scan.waiting_for_a_free_measuring_slot", "Waiting for a free measuring slot…");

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

export type ScanPoll =
  | { status: "card"; card: ScanCard }
  | { status: "error"; httpStatus: number; code: string; messageKey: string; detail: string };

/** The waiting card. `ready` means the result page can show the grade. */
export async function scanCard(token: string): Promise<ScanPoll> {
  const [loaded, entries] = await Promise.all([loadScan(token), wordingEntries("site")]);

  if (loaded.status === "error") {
    return {
      status: "error",
      httpStatus: loaded.httpStatus,
      code: loaded.code,
      messageKey: loaded.messageKey,
      detail: loaded.detail,
    };
  }
  if (loaded.status === "missing") return { status: "card", card: stoppedCard(entries) };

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
    status: "card",
    card: {
      name,
      title: name
        ? fillTemplate(wording(entries, "site.scan.grading", "Grading {domain}"), { domain: name })
        : wording(entries, "site.scan.waiting_for_a_free_measuring_slot", "Waiting for a free measuring slot…"),
      message: readable
        ? wording(entries, "site.scan.waiting_for_a_free_measuring_slot", "Waiting for a free measuring slot…")
        : waitingMessage(scan, entries, failureDetail),
      ready: readable,
      polling: !STOPPED.has(scan.status),
      waitMs: scan.startsBy ? 300_000 : 30_000,
      directory: directory.text,
      directoryReady: directory.ready,
    },
  };
}

function scoreLabel(score: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(score);
}

/** The grade for the result page. Null until the scan is ready and readable. */
export async function readyGrade(token: string): Promise<LiveGrade | null> {
  const loaded = await loadScan(token);

  if (loaded.status !== "ok" || loaded.scan.status !== "ready" || !loaded.scan.grade?.grade) return null;

  const scan = loaded.scan;
  const grade = scan.grade;
  if (!grade?.grade) return null;

  const entries = await wordingEntries("site");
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

  return {
    name,
    domain: grade.business?.domain || scan.lead?.domain || "",
    headline: name
      ? fillTemplate(wording(entries, "site.scan.free_visibility_grade", "Free Visibility Grade: {domain}"), {
          domain: name,
        })
      : "Free Visibility Grade",
    categoryLine: category
      ? fillTemplate(wording(entries, "site.scan.category_category", "Category: {category}"), { category })
      : null,
    letter: grade.grade.letter,
    score: scoreLabel(grade.grade.score),
    areas: (grade.areas ?? []).map((area) => ({
      name: area.name,
      score: area.score ?? null,
      label: area.score == null ? notMeasured : scoreLabel(area.score),
    })),
    directory: directory.text,
    directoryReady: directory.ready,
    measured: grade.standard && measured ? `Visigain Standard ${grade.standard}, scanned ${measured}.` : null,
  };
}
