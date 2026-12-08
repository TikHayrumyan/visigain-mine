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

function many(value: string | string[] | undefined): string[] {
  const list = Array.isArray(value) ? value : value ? [value] : [];
  return list.map((item) => item.trim()).filter(Boolean).slice(0, 3);
}

/** Step 1. A picked business arrives from select, already filled in. */
export default async function ScanPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const page = await gradePage({
    placeId: one(params.place),
    selection: one(params.selection, 4_000),
    name: one(params.name),
    website: one(params.website),
    address: one(params.address),
    category: one(params.category, 120),
    suggested: many(params.suggested),
  });

  return <ScanView page={page} />;
}
