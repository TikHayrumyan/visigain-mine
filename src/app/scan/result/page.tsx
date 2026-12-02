import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { Result } from "@/components/scan/result";
import { fillTemplate } from "@/lib/api/categories";
import { gradeOpinion } from "@/lib/api/legal";
import { livePricing } from "@/lib/api/pricing";
import { readyGrade } from "@/lib/api/scan-status";
import { wording, wordingEntries } from "@/lib/api/wording";

export const metadata: Metadata = {
  title: "Free grade · Visigain",
};

type Search = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined): string {
  const text = Array.isArray(value) ? value[0] : value;
  return (text ?? "").trim();
}

/** Step 3. A token shows that grade. Without one, the page stays the designed example. */
export default async function ResultPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const token = one(params.token);
  const website = one(params.website);

  if (token) {
    const [live, pricing, opinion, entries] = await Promise.all([
      readyGrade(token),
      livePricing(),
      gradeOpinion(),
      wordingEntries("site"),
    ]);
    if (!live) redirect(`/scan/waiting?token=${encodeURIComponent(token)}`);
    const reportLabel = pricing
      ? fillTemplate(wording(entries, "site.scan.get_the_full_report", "Get the Full Report ({price})"), {
          price: pricing.fullReport,
        })
      : null;
    return (
      <Result
        website={live.domain || live.name || website}
        live={live}
        token={token}
        reportLabel={reportLabel}
        opinion={opinion}
      />
    );
  }

  return <Result website={website || "skinworksmed.com"} />;
}
