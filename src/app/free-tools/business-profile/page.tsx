import type { Metadata } from "next";
import { Cta } from "@/components/home/cta/cta";
import { FreeToolHero } from "@/components/free-tools/hero";
import { ProfileForm } from "@/components/free-tools/profile-form";
import { freeTools } from "@/lib/api/free-tools";
import { placeSearchSettings } from "@/lib/api/place-search";
import { wordingEntries } from "@/lib/api/wording";
import { toolCopy } from "@/lib/free-tools/copy";

export async function generateMetadata(): Promise<Metadata> {
  const site = await wordingEntries("site");
  const copy = toolCopy(site, {});

  return {
    title: `${copy.profileTitle} · Visigain`,
    description: copy.profileLead,
    alternates: { canonical: "/free-tools/business-profile" },
  };
}

/** How complete a public Google listing is. */
export default async function BusinessProfilePage() {
  const [catalogue, search, site, errors] = await Promise.all([
    freeTools(),
    placeSearchSettings(),
    wordingEntries("site"),
    wordingEntries("errors"),
  ]);
  const copy = toolCopy(site, errors);

  return (
    <>
      <FreeToolHero title={copy.profileTitle} subtitle={copy.profileLead} />
      <section className="bg-bg pt-12 pb-16 lg:pt-16 lg:pb-24">
        <div className="mx-auto w-full max-w-360 px-5 lg:px-30">
          {catalogue.profileAvailable ? (
            <ProfileForm
              siteKey={catalogue.siteKey}
              action={catalogue.profileAction}
              search={search}
              showAttribution={catalogue.attribution === "google_maps"}
              copy={copy}
            />
          ) : (
            <p className="max-w-200 text-body-l text-muted">{copy.unavailable}</p>
          )}
        </div>
      </section>
      <Cta search={search} />
    </>
  );
}
