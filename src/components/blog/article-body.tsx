import Link from "next/link";
import { externalRel } from "@/lib/external-rel";
import type { ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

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

function componentsFor(page: boolean, answer: boolean): Components {
  const heading = page ? "text-headline-m" : "text-headline-s";
  const copy = answer ? "text-body-m text-muted" : "text-body-l text-muted ";

  return {
  h1: ({ children }) => <h2 className={`font-display text-fg ${heading}`}>{children}</h2>,
  h2: ({ children }) => <h2 className={`font-display text-fg ${heading}`}>{children}</h2>,
  h3: ({ children }) => <h3 className="font-display text-title-l text-fg">{children}</h3>,
  h4: ({ children }) => <h4 className="font-display text-title-s text-fg">{children}</h4>,
  p: ({ children }) => <p className={copy}>{children}</p>,
  a: ({ href, children }) => <MarkdownLink href={href}>{children}</MarkdownLink>,
  strong: ({ children }) => <strong className="font-medium text-fg">{children}</strong>,
  ul: ({ children }) => <ul className="flex list-disc flex-col gap-2 pl-5 text-body-l text-muted">{children}</ul>,
  ol: ({ children }) => <ol className="flex list-decimal flex-col gap-2 pl-5 text-body-l text-muted">{children}</ol>,
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-line-darken pl-4 text-body-l text-muted">{children}</blockquote>
  ),
  hr: () => <hr className="border-0 border-t border-line" />,
  pre: ({ children }) => (
    <pre className="overflow-x-auto rounded-card bg-surface-subtle p-4 text-body-m text-fg">{children}</pre>
  ),
  code: ({ children }) => <code className="rounded bg-surface-subtle px-1 text-fg">{children}</code>,
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-body-m text-muted">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border-b border-line py-2 pr-4 font-medium text-fg">{children}</th>,
  td: ({ children }) => <td className="border-b border-line py-2 pr-4">{children}</td>,
  img: ({ src, alt }) =>
    src ? (
      // The picture's host arrives with the article, so it cannot be declared for next/image.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt ?? ""} className="h-auto max-w-full rounded-card" />
    ) : null,
  };
}

/** The approved markdown, set in the same type as the rest of the site. Raw HTML is not rendered. */
export function ArticleBody({
  markdown,
  variant = "article",
}: {
  markdown: string;
  variant?: "article" | "page" | "answer";
}) {
  const frame =
    variant === "page"
      ? "flex max-w-200 flex-col gap-5 [&>h2]:mt-10 [&>h3]:mt-6 [&>h2:first-child]:mt-0 [&>h3:first-child]:mt-0"
      : "flex max-w-200 flex-col gap-4 [&>h2]:mt-6 [&>h3]:mt-4 [&>h2:first-child]:mt-0 [&>h3:first-child]:mt-0 [&_pre_code]:bg-transparent [&_pre_code]:p-0 pb-4";

  return (
    <div className={frame}>
      <Markdown remarkPlugins={[remarkGfm]} components={componentsFor(variant === "page", variant === "answer")}>
        {markdown}
      </Markdown>
    </div>
  );
}
