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

const FREE_SCAN: GuideAction = { label: "Get Your Free Scan", href: "/scan" };

/** The approved pages under Solutions and Features. Free-tool pages in the same file stay out. */
export function parseGuides(source: string): GuidePage[] {
  const text = source.replace(/\r\n/g, "\n");
  const pages: GuidePage[] = [];
  let group: string | null = null;

  for (const part of text.split("\n---\n")) {
    const pageAt = part.indexOf("## PAGE ");
    if (pageAt < 0) {
      const title = part.match(/^# FEATURES · (.+)$/m)?.[1]?.trim();
      if (title) group = title;
      continue;
    }

    const before = part.slice(0, pageAt).match(/# FEATURES · (.+)\s*$/);
    if (before?.[1]) group = before[1].trim();

    const chunk = part.slice(pageAt);
    const path = chunk.match(/\*\*URL:\*\*\s+(\/\S+)/)?.[1];
    if (!path || (!path.startsWith("/solutions/") && !path.startsWith("/features/"))) continue;

    const menu = field(chunk, "Menu");
    const seoTitle = field(chunk, "SEO title");
    const description = field(chunk, "Description");
    const button = field(chunk, "Button");
    const headingMatch = chunk.match(/\n# ([^\n]+)\n/);
    const story = headingMatch?.index === undefined ? "" : chunk.slice(headingMatch.index + headingMatch[0].length);
    const [copy, questionsBlock] = story.split("\n## Questions owners ask\n");
    const slug = path.split("/").pop();

    if (!menu || !seoTitle || !description || !button || !headingMatch?.[1] || !copy || !questionsBlock || !slug) {
      throw new Error(`Guide page ${path} is missing its title, menu, or questions.`);
    }

    const blocks = copy.trim().split(/\n\n+/);
    const lead = visibleCopy(blocks[0] ?? "");
    const body = visibleCopy(blocks.slice(1).join("\n\n"));
    const questions: GuideQuestion[] = [];
    const closing: string[] = [];

    for (const block of questionsBlock.trim().split(/\n\n+/)) {
      const question = block.match(/^\*\*(.+?)\*\*\s*\n+([\s\S]+)$/);
      if (!question?.[1] || !question[2]) {
        closing.push(block);
        continue;
      }
      const answer = visibleAnswer(question[2]);
      if (answer) questions.push({ question: question[1].trim(), answer });
    }

    const section = path.startsWith("/solutions/") ? "solutions" : "features";

    pages.push({
      section,
      group: section === "features" ? group : null,
      slug,
      path,
      menu,
      seoTitle,
      description,
      heading: headingMatch[1].trim(),
      lead,
      body,
      questions,
      closing: visibleCopy(closing.join("\n\n")),
      ...actions(button),
    });
  }

  return pages;
}

/** Drops a sentence whose price is missing. A present price is written in place of the token. */
export function fillPrices(value: string, prices: GuidePrices): string {
  return tidy(
    value.replace(/[^.!?\n]*\{price:(full_report|monitoring_monthly)\}[^.!?\n]*[.!?]?/g, (sentence, key: string) => {
      const amount = key === "full_report" ? prices.fullReport : prices.monitoring;
      return amount ? sentence.split(`{price:${key}}`).join(amount) : "";
    }),
  );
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
      acceptedAnswer: { "@type": "Answer", text: plain(item.answer) },
    })),
  };
}

function field(chunk: string, name: string): string | null {
  return chunk.match(new RegExp(`\\*\\*${name}:\\*\\*\\s+(.+)`))?.[1]?.trim() ?? null;
}

function actions(button: string): { primary: GuideAction; secondary: GuideAction | null } {
  if (button.startsWith("Get the Full Report")) {
    return { primary: { label: "Get the Full Report", href: "/pricing" }, secondary: FREE_SCAN };
  }
  if (button.startsWith("Start Monitoring")) {
    return { primary: { label: "Start Monitoring", href: "/pricing" }, secondary: FREE_SCAN };
  }
  if (button.startsWith("Book a call")) {
    return { primary: { label: "Book a call", href: "https://cal.com/visigain/discovery" }, secondary: null };
  }
  const connect = button.match(/\((\/[^)]+)\)/);
  if (button.startsWith("See how to connect") && connect?.[1]) {
    return { primary: { label: "See how to connect", href: connect[1] }, secondary: null };
  }
  return { primary: FREE_SCAN, secondary: null };
}

/** A marked answer stays in the source file and is left off the page. */
function visibleAnswer(answer: string): string | null {
  if (/<!--\s*L:[\s\S]*?-->\s*$/.test(answer.trim())) return null;
  const text = visibleCopy(answer);
  return text || null;
}

function visibleCopy(value: string): string {
  return tidy(value.replace(/[^.!?\n]*[.!?]\s*<!--\s*L:[\s\S]*?-->/g, ""));
}

function tidy(value: string): string {
  return value
    .replace(/<!--\s*VERIFIED:[\s\S]*?-->/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function plain(value: string): string {
  return value
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
