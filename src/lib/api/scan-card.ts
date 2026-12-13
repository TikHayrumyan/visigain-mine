import { z } from "zod";

/** What the waiting page reads while a grade is running. */
export const scanCardSchema = z.object({
  name: z.string(),
  title: z.string(),
  message: z.string(),
  ready: z.boolean(),
  polling: z.boolean(),
  waitMs: z.number().int().positive(),
  directory: z.string(),
  directoryReady: z.boolean(),
  progress: z.number().min(0).max(100).default(0),
  steps: z
    .array(
      z.object({
        label: z.string(),
        state: z.enum(["done", "current", "upcoming"]),
      }),
    )
    .default([]),
  queue: z.string().nullable().default(null),
});

export type ScanCard = z.infer<typeof scanCardSchema>;

export type GradeCheck = {
  title: string;
  area: string;
  state: string;
  locked: boolean;
};

export type GradeFix = {
  open: string;
  title: string;
  area: string;
  why: string;
  fix: string;
  summary: string;
  effort: string;
  diy: boolean | null;
};

export type GradeMore = {
  open: string;
  title: string;
  effort: string;
  diy: boolean | null;
};

export type GradeFact = {
  label: string;
  state: string;
};

export type GradeLabels = {
  passed: string;
  needsWork: string;
  needsWorkLocked: string;
  notMeasured: string;
  whatWeChecked: string;
  showAll: string;
  yourFirstFixes: string;
  biggest: string;
  easiest: string;
  more: string;
  yourself: string;
  yes: string;
  needsHelp: string;
  yourWebsite: string;
  nap: string;
  speed: string;
  crawlers: string;
  profile: string;
  maps: string;
  ai: string;
  nearby: string;
  problem: string;
  fix: string;
};

export type LiveGrade = {
  name: string;
  domain: string;
  headline: string;
  note: string;
  categoryLine: string | null;
  letter: string;
  score: string;
  average: { label: string; value: string; mark: string | null; above: boolean } | null;
  areas: readonly { name: string; score: number | null; label: string }[];
  directory: string;
  directoryReady: boolean;
  measured: string | null;
  fixes: readonly GradeFix[];
  more: readonly GradeMore[];
  checks: readonly GradeCheck[];
  website: readonly GradeFact[];
  nap: readonly GradeFact[];
  crawlers: string | null;
  speed: string | null;
  profile: string | null;
  map: { sentence: string; names: readonly string[] } | null;
  ai: { lines: readonly string[]; namedInsteadLabel: string | null; namedInstead: readonly string[] } | null;
  forward: { label: string; helper: string | null; mailto: string } | null;
  competitor: { name: string; letter: string; score: string } | null;
  lockedFixes: string | null;
  labels: GradeLabels;
};
