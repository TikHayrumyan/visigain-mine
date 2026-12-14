export type GuideAction = {
  label: string;
  href: string;
};

export type GuideQuestion = {
  question: string;
  answer: string;
};

export type GuidePage = {
  section: "solutions" | "features";
  group: string | null;
  slug: string;
  path: string;
  menu: string;
  seoTitle: string;
  description: string;
  heading: string;
  lead: string;
  body: string;
  questions: readonly GuideQuestion[];
  closing: string;
  primary: GuideAction;
  secondary: GuideAction | null;
};

export type GuidePrices = {
  fullReport: string | null;
  monitoring: string | null;
};

/** Drops a sentence whose price is missing. A present price is written in place of the token. */
export function fillPrices(value: string, prices: GuidePrices): string {
  return value
    .replace(/[^.!?\n]*\{price:(full_report|monitoring_monthly)\}[^.!?\n]*[.!?]?/g, (sentence, key: string) => {
      const amount = key === "full_report" ? prices.fullReport : prices.monitoring;
      return amount ? sentence.split(`{price:${key}}`).join(amount) : "";
    })
    .replace(/[ \t]+\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function presentGuide(page: GuidePage, prices: GuidePrices): GuidePage {
  return {
    ...page,
    lead: fillPrices(page.lead, prices),
    body: fillPrices(page.body, prices),
    closing: fillPrices(page.closing, prices),
    questions: page.questions.flatMap((item) => {
      const answer = fillPrices(item.answer, prices);
      return answer ? [{ question: item.question, answer }] : [];
    }),
  };
}

/** FAQPage for the questions that are actually shown. */
export function guideFaqLd(questions: readonly GuideQuestion[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: questions.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer
          .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
          .replace(/\*\*/g, "")
          .replace(/\s+/g, " ")
          .trim(),
      },
    })),
  };
}
