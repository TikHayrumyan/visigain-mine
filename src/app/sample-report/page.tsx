import type { Metadata } from "next";
import { SampleHero } from "@/components/sample-report/sample-hero";
import { SampleReport } from "@/components/sample-report/sample-report";
import { loadSampleReport } from "@/lib/api/sample-report";

export const metadata: Metadata = {
  title: "Sample report · Visigain",
};

/** A sample of a full report. The cards come from GET /sample-report. */
export default async function SampleReportPage() {
  const report = await loadSampleReport();

  return (
    <>
      <SampleHero />
      <SampleReport report={report} />
    </>
  );
}
