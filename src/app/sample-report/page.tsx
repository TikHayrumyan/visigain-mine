import type { Metadata } from "next";
import { SampleHero } from "@/components/sample-report/sample-hero";
import { SampleReport } from "@/components/sample-report/sample-report";
import { loadSampleReport } from "@/lib/api/sample-report";
import { wordingSentence } from "@/lib/api/wording";

export const metadata: Metadata = {
  title: "Sample report · Visigain",
  alternates: { canonical: "/sample-report" },
};

/** A sample of a full report. The cards come from GET /sample-report. */
export default async function SampleReportPage() {
  const [report, notice] = await Promise.all([
    loadSampleReport(),
    wordingSentence(
      "site.sample.this_is_a_sample_the_business",
      "The business and its findings are made up. Your real report has the same parts, filled with what we found for your business.",
    ),
  ]);

  return (
    <>
      <SampleHero />
      <SampleReport report={report} notice={notice} />
    </>
  );
}
