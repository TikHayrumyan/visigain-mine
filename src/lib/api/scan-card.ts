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
});

export type ScanCard = z.infer<typeof scanCardSchema>;

export type LiveGrade = {
  name: string;
  domain: string;
  headline: string;
  categoryLine: string | null;
  letter: string;
  score: string;
  areas: readonly { name: string; score: number | null; label: string }[];
  directory: string;
  directoryReady: boolean;
  measured: string | null;
};
