import type { Metadata } from "next";
import Link from "next/link";
import { cookies, headers } from "next/headers";
import { BlogNoticeBlock } from "@/components/blog/blog-notice";
import { ChoiceControls } from "@/components/legal/choice-controls";
import { FilledText } from "@/components/legal/filled-text";
import { LegalHero } from "@/components/legal/legal-hero";
import { Cta } from "@/components/home/cta/cta";
import { companyFacts } from "@/lib/api/about";
import { liveLegalNotice } from "@/lib/api/legal";
import { wordingEntries, wordingSentence } from "@/lib/api/wording";
import { COMPANY } from "@/config/navigation";
import { noticeChoice, NOTICE_COOKIE } from "@/lib/consent";
import { GOOGLE_ANALYTICS_OPT_OUT, OPT_OUT_SUBJECT, privacyText } from "@/lib/legal/choices";

const LOAD_FAILED = "Something went wrong on our side. Please try again in a minute.";

export async function generateMetadata(): Promise<Metadata> {
  const entries = await wordingEntries("site");
  const copy = privacyText(entries);

  return {
    title: `${copy.title} · Visigain`,
    description: copy.lead,
    alternates: { canonical: "/privacy-choices" },
  };
}

/** Cookie settings: the notice lines, and agree or opt out for this browser. */
export default async function PrivacyChoicesPage() {
  const [notice, site, common, company, failure, jar, headerList] = await Promise.all([
    liveLegalNotice(),
    wordingEntries("site"),
    wordingEntries("common"),
    companyFacts(),
    wordingSentence("errors.global_error.something_went_wrong_on_our_side", LOAD_FAILED),
    cookies(),
    headers(),
  ]);
  const copy = privacyText({ ...common, ...site });
  const email = company?.email ?? COMPANY.email;

  if (!notice) {
    return (
      <>
        <LegalHero title={copy.title} subtitle={copy.lead} />
        <BlogNoticeBlock title={copy.title} text={failure} />
        <Cta />
      </>
    );
  }

  const choice = noticeChoice(jar.get(NOTICE_COOKIE)?.value, notice.version);
  const gpc = headerList.get("sec-gpc") === "1";

  return (
    <>
      <LegalHero title={copy.title} subtitle={copy.lead} />
      <section className="bg-bg pt-12 lg:pt-16">
        <div className="mx-auto flex w-full max-w-360 flex-col gap-8 px-5 lg:px-30">
          <ChoiceControls
            version={notice.version}
            gpc={gpc}
            initial={choice}
            agree={notice.agree}
            optOut={notice.optOut}
            failure={failure}
            shareLabel={copy.shareLabel}
            partners={copy.partners}
            gpcLabel={copy.gpcLabel}
            gpcDetected={copy.gpcDetected}
            gpcClear={copy.gpcClear}
            gpcOptedOut={copy.gpcOptedOut}
            sharingOn={copy.sharingOn}
            optedOut={copy.optedOut}
            analyticsLabel={copy.analyticsLabel}
            analyticsOn={copy.analyticsOn}
            analyticsOff={copy.analyticsOff}
            saved={copy.saved}
          />
          <div className="flex max-w-200 flex-col gap-4 text-body-l text-muted">
            <p>
              <FilledText
                template={copy.explanation}
                slots={{
                  public_email: (
                    <a
                      href={`mailto:${email}?subject=${encodeURIComponent(OPT_OUT_SUBJECT)}`}
                      className="text-fg underline underline-offset-2"
                    >
                      {email}
                    </a>
                  ),
                  google_s_opt_link: (
                    <a
                      href={GOOGLE_ANALYTICS_OPT_OUT}
                      className="text-fg underline underline-offset-2"
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      {copy.googleAddOn}
                    </a>
                  ),
                }}
              />
            </p>
            <p>
              <FilledText
                template={copy.details}
                slots={{
                  cookie_policy_link: (
                    <Link href="/cookies" className="text-fg underline underline-offset-2">
                      {copy.cookiePolicy}
                    </Link>
                  ),
                }}
              />
            </p>
          </div>
        </div>
      </section>
      <Cta />
    </>
  );
}
