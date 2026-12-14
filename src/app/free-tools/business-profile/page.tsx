import type { Metadata } from "next";
import { Cta } from "@/components/home/cta/cta";
import { FreeToolHero } from "@/components/free-tools/hero";
import { ProfileForm } from "@/components/free-tools/profile-form";
import { FreeToolStory } from "@/components/free-tools/story";
import { PROFILE_PAGE } from "@/content/free-tool-pages";
import { freeTools } from "@/lib/api/free-tools";
import { placeSearchSettings } from "@/lib/api/place-search";
import { wordingEntries } from "@/lib/api/wording";
import { articleShareImage } from "@/lib/article-seo";
import { toolCopy } from "@/lib/free-tools/copy";

export const metadata: Metadata = {
  title: PROFILE_PAGE.seoTitle,
  description: PROFILE_PAGE.description,
  alternates: { canonical: "/free-tools/business-profile" },
  openGraph: {
    title: PROFILE_PAGE.seoTitle,
    description: PROFILE_PAGE.description,
    url: "/free-tools/business-profile",
    images: [articleShareImage],
  },
};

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
      <section className="bg-bg pt-12 lg:pt-16">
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
      <FreeToolStory body={PROFILE_PAGE.body} questions={PROFILE_PAGE.questions} />
      <Cta search={search} />
    </>
  );
}
