import Link from "next/link";
import { ArticleBody } from "@/components/blog/article-body";
import { ArticleHero } from "@/components/blog/article-hero";
import { Cta } from "@/components/home/cta/cta";
import { Faq } from "@/components/home/faq/faq";
import { PRIMARY_BUTTON } from "@/components/ui/button-styles";
import { externalRel } from "@/lib/external-rel";
import { livePricing } from "@/lib/api/pricing";
import { guideFaqLd, presentGuide, type GuideAction, type GuidePage } from "@/lib/guides/parse";

/** One Solutions or Features page: the site's dark title, the approved copy, its questions, then the closing scan. */
export async function GuidePageView({ page }: { page: GuidePage }) {
  const prices = await livePricing();
  const view = presentGuide(page, {
    fullReport: prices?.fullReport ?? null,
    monitoring: prices?.monitoring ?? null,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(guideFaqLd(view.questions)).replaceAll("<", "\\u003c") }}
      />
      <ArticleHero title={view.heading}>
        {view.lead ? <ArticleBody markdown={view.lead} /> : null}
      </ArticleHero>
      {view.body ? (
        <section className="bg-bg pt-12 lg:pt-16">
          <div className="mx-auto w-full max-w-360 px-5 lg:px-30">
            <ArticleBody markdown={view.body} variant="page" />
          </div>
        </section>
      ) : null}
      {view.questions.length > 0 ? (
        <Faq
          layout="stack"
          heading="Questions owners ask"
          questions={view.questions.map((item) => ({
            question: item.question,
            answer: (
              <div className="pt-2.5">
                <ArticleBody markdown={item.answer} variant="answer" />
              </div>
            ),
          }))}
        />
      ) : null}
      <section className="bg-bg pt-12 pb-4 lg:pt-16">
        <div className="mx-auto flex w-full max-w-360 flex-col items-start gap-6 px-5 lg:px-30">
          {view.closing ? <ArticleBody markdown={view.closing} /> : null}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <GuideButton action={view.primary} prominent />
            {view.secondary ? <GuideButton action={view.secondary} prominent={false} /> : null}
          </div>
        </div>
      </section>
      <Cta />
    </>
  );
}

function GuideButton({ action, prominent }: { action: GuideAction; prominent: boolean }) {
  const className = prominent
    ? `${PRIMARY_BUTTON} h-12 px-6`
    : "text-body-m text-fg underline underline-offset-2";
  const external = /^https?:\/\//i.test(action.href);

  if (!external) {
    return (
      <Link href={action.href} className={className}>
        {action.label}
      </Link>
    );
  }

  return (
    <a href={action.href} className={className} target="_blank" rel={externalRel(action.href)}>
      {action.label}
    </a>
  );
}
