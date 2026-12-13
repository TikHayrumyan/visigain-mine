import Link from "next/link";
import { externalRel } from "@/lib/external-rel";
import type { ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Question } from "./questions";

function MarkdownLink({ href, children }: { href?: string; children?: ReactNode }) {
  const className = "text-fg underline underline-offset-2";
  const value = href?.trim();

  if (!value) return <>{children}</>;

  if (value.startsWith("/") && !value.startsWith("//")) {
    return (
      <Link href={value} className={className}>
        {children}
      </Link>
    );
  }

  const external = /^https?:\/\//i.test(value) || value.startsWith("//");

  return (
    <a href={value} className={className} {...(external ? { target: "_blank", rel: externalRel(value) } : {})}>
      {children}
    </a>
  );
}

const components: Components = {
  p: ({ children }) => <p>{children}</p>,
  a: ({ href, children }) => <MarkdownLink href={href}>{children}</MarkdownLink>,
  strong: ({ children }) => <strong className="font-medium text-fg">{children}</strong>,
  ul: ({ children }) => <ul className="flex list-disc flex-col gap-1 pl-5">{children}</ul>,
  ol: ({ children }) => <ol className="flex list-decimal flex-col gap-1 pl-5">{children}</ol>,
};

/** A published answer. Markdown stays on the server; raw HTML is escaped. */
export function FaqAnswer({ markdown }: { markdown: string }) {
  return (
    <div className="flex flex-col gap-2 pt-2.5 text-body-m text-muted">
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {markdown}
      </Markdown>
    </div>
  );
}

export function faqQuestions(entries: readonly { id: string; question: string; answer: string }[]): Question[] {
  return entries.map((item) => ({
    id: item.id,
    question: item.question,
    answer: <FaqAnswer markdown={item.answer} />,
  }));
}
