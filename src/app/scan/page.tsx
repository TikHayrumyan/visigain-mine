import type { Metadata } from "next";
import { ScanView } from "@/components/scan/scan-view";
import { gradePage } from "@/lib/api/grade-form";

export const metadata: Metadata = {
  title: "Free scan · Visigain",
  alternates: { canonical: "/scan" },
};

type Search = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined, max = 300): string {
  const text = Array.isArray(value) ? value[0] : value;
  return (text ?? "").trim().slice(0, max);
}

/** Step 1. A picked business arrives as `place` and `session`. Select fills the form. */
export default async function ScanPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const page = await gradePage({
    placeId: one(params.place),
    session: one(params.session),
    name: one(params.name),
    website: one(params.website),
  });

  return <ScanView page={page} />;
}
