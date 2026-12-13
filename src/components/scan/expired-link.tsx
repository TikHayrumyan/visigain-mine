import { ExpiredLinkView } from "@/components/scan/expired-link-view";
import { wording, wordingEntries } from "@/lib/api/wording";

/** The sentence and button the wordings API sends for a missing or expired grade link. */
export async function ExpiredLink() {
  const entries = await wordingEntries("site");

  return (
    <ExpiredLinkView
      message={wording(entries, "site.v.this_link_has_expired", "This link has expired.")}
      label={wording(entries, "site.v.get_a_fresh_free_grade", "Get a fresh free grade")}
    />
  );
}
