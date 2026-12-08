import "server-only";

import { backendFetch } from "./backend-fetch";
import { wordingEntries } from "./wording";
import { sampleReportView, type SampleReportView } from "../sample-report";

const TIMEOUT_MS = 2_500;

/** The invented full report. Null when the grade did not load. */
export async function loadSampleReport(): Promise<SampleReportView | null> {
  try {
    const [response, entries] = await Promise.all([
      backendFetch("/api/v1/sample-report", { signal: AbortSignal.timeout(TIMEOUT_MS) }),
      wordingEntries("site"),
    ]);
    if (!response.ok) return null;
    return sampleReportView(await response.json(), entries);
  } catch {
    return null;
  }
}
