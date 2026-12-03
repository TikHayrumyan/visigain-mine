import type { Metadata } from "next";
import { ScanView } from "@/components/scan/scan-view";
import { gradePage } from "@/lib/api/grade-form";

export const metadata: Metadata = {
  title: "Free scan · Visigain",
};

type Search = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined, max = 300): string {
  const text = Array.isArray(value) ? value[0] : value;
  return (text ?? "").trim().slice(0, max);
}

/** Step 1. A picked business arrives as `place` and `session`, or with a `selection` already in hand. */
export default async function ScanPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const page = await gradePage({
    placeId: one(params.place),
    session: one(params.session),
    selection: one(params.selection, 4_000),
    name: one(params.name),
    website: one(params.website),
    address: one(params.address),
  });

  return <ScanView page={page} />;
}
