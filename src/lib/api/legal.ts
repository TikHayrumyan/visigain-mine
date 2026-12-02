import "server-only";

import { z } from "zod";
import { backendApiOrigin, backendSiteOrigin } from "./backend";

const TIMEOUT_MS = 2_500;

const legalLinesSchema = z
  .object({
    noticeVersion: z.string().min(1),
    notice: z.object({
      standardMarkdown: z.string().min(1),
      gpcMarkdown: z.string().min(1),
    }),
    noticeButtons: z.object({
      agree: z.string().min(1),
      optOut: z.string().min(1),
    }),
  })
  .passthrough();

export type LegalNotice = {
  version: string;
  standardMarkdown: string;
  gpcMarkdown: string;
  agree: string;
  optOut: string;
};

const consentLinesSchema = z
  .object({
    freeScanConsent: z.string().min(1),
    marketingConsent: z.string().min(1),
  })
  .passthrough();

const opinionSchema = z.object({ gradeOpinionLine: z.string().min(1) }).passthrough();

/** The result-page disclaimer. Null when the line did not load. */
export async function gradeOpinion(): Promise<string | null> {
  try {
    const response = await fetch(`${backendApiOrigin()}/api/v1/legal/lines`, {
      headers: { accept: "application/json", origin: backendSiteOrigin() },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: 60 },
    });

    if (!response.ok) return null;

    const parsed = opinionSchema.safeParse(await response.json());

    return parsed.success ? parsed.data.gradeOpinionLine : null;
  } catch {
    return null;
  }
}

/** The two free-grade checkboxes, word for word. Null when the lines did not load. */
export async function gradeConsent(): Promise<{ freeScan: string; marketing: string } | null> {
  try {
    const response = await fetch(`${backendApiOrigin()}/api/v1/legal/lines`, {
      headers: { accept: "application/json", origin: backendSiteOrigin() },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: 60 },
    });

    if (!response.ok) return null;

    const parsed = consentLinesSchema.safeParse(await response.json());

    if (!parsed.success) return null;

    return { freeScan: parsed.data.freeScanConsent, marketing: parsed.data.marketingConsent };
  } catch {
    return null;
  }
}

/** The privacy notice, word for word. A failure leaves the banner off rather than inventing the sentence. */
export async function liveLegalNotice(): Promise<LegalNotice | null> {
  try {
    const response = await fetch(`${backendApiOrigin()}/api/v1/legal/lines`, {
      headers: { accept: "application/json", origin: backendSiteOrigin() },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: 60 },
    });

    if (!response.ok) return null;

    const parsed = legalLinesSchema.safeParse(await response.json());

    if (!parsed.success) return null;

    return {
      version: parsed.data.noticeVersion,
      standardMarkdown: parsed.data.notice.standardMarkdown,
      gpcMarkdown: parsed.data.notice.gpcMarkdown,
      agree: parsed.data.noticeButtons.agree,
      optOut: parsed.data.noticeButtons.optOut,
    };
  } catch {
    return null;
  }
}
