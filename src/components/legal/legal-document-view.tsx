import Link from "next/link";
import { ArticleBody } from "@/components/blog/article-body";
import { FilledText } from "@/components/legal/filled-text";
import { LegalHero } from "@/components/legal/legal-hero";

/** The current or archived legal text, with the way back to the version in force. */
export function LegalDocumentView({
  title,
  english,
  markdown,
  note,
  history,
}: {
  title: string;
  english: string;
  markdown: string;
  note: {
    inForce: boolean;
    version: string;
    path: string;
    published: string;
    inForceLabel: string;
  } | null;
  history: { heading: string; links: readonly { href: string; label: string }[] } | null;
}) {
  return (
    <>
      <LegalHero title={title} subtitle={english} />
      <section className="bg-bg pt-12 lg:pt-16">
        <div className="mx-auto flex w-full max-w-360 flex-col gap-10 px-5 lg:px-30">
          {note ? (
            <article className="max-w-200 rounded-panel-sm border border-line bg-surface p-6 text-body-l text-muted lg:p-8">
              {note.inForce ? (
                <p>
                  <Link href={note.path} className="text-fg underline underline-offset-2">
                    {note.inForceLabel}
                  </Link>
                </p>
              ) : (
                <p>
                  <FilledText
                    template={note.published}
                    slots={{
                      value: note.version,
                      legal_route: (
                        <Link href={note.path} className="text-fg underline underline-offset-2">
                          {note.path}
                        </Link>
                      ),
                    }}
                  />
                </p>
              )}
            </article>
          ) : null}
          <ArticleBody markdown={markdown} />
          {history && history.links.length > 0 ? (
            <div className="flex max-w-200 flex-col gap-4">
              <h2 className="font-display text-title-l text-fg">{history.heading}</h2>
              <ul className="flex flex-col gap-2">
                {history.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-body-l text-fg underline underline-offset-2">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}
