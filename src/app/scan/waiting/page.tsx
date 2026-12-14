import { Suspense } from "react";
import type { Metadata } from "next";
import { ExpiredLink } from "@/components/scan/expired-link";
import { Waiting } from "@/components/scan/waiting";
import { wording, wordingEntries } from "@/lib/api/wording";

export const metadata: Metadata = {
  title: "Grading · Visigain",
  alternates: { canonical: "/scan/waiting" },
};

type Search = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined): string {
  const text = Array.isArray(value) ? value[0] : value;
  return (text ?? "").trim();
}

/** Step 2, shown right after the form. Without a token, the link is not a grade. */
export default async function WaitingPage({ searchParams }: { searchParams: Promise<Search> }) {
  const token = one((await searchParams).token);
  if (!token) return <ExpiredLink />;

  const entries = await wordingEntries("site");

  return (
    <Suspense>
      <Waiting
        expiredMessage={wording(entries, "site.v.this_link_has_expired", "This link has expired.")}
        expiredLabel={wording(entries, "site.v.get_a_fresh_free_grade", "Get a fresh free grade")}
        aside={wording(
          entries,
          "site.scan.this_usually_takes_5_to_15",
          "This usually takes 5 to 15 minutes. You can close this page; we'll email you.",
        )}
        updates={wording(
          entries,
          "site.scan.this_page_updates_by_itself_while",
          "This page updates by itself while we grade.",
        )}
      />
    </Suspense>
  );
}
