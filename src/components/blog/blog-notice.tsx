import Link from "next/link";
import { OUTLINE_LINK } from "@/components/ui/button-styles";

/** A quiet card for an empty list, a failed load, or a missing piece. */
export function BlogNotice({
  title,
  text,
  action,
  heading = "h2",
}: {
  title: string;
  text: string;
  action?: { href: string; label: string };
  heading?: "h2" | "h3";
}) {
  const Title = heading;

  return (
    <article className="flex max-w-200 flex-col items-start gap-4 rounded-panel-sm border border-line bg-surface p-6 lg:p-8">
      <Title className="font-display text-title-l text-fg">{title}</Title>
      <p className="text-body-l text-muted">{text}</p>
      {action ? (
        <Link href={action.href} className={OUTLINE_LINK}>
          {action.label}
        </Link>
      ) : null}
    </article>
  );
}

/** The same card, in the page column under the hero. */
export function BlogNoticeBlock({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: { href: string; label: string };
}) {
  return (
    <section className="bg-bg pt-16 lg:pt-30">
      <div className="mx-auto w-full max-w-360 px-5 lg:px-30">
        <BlogNotice title={title} text={text} action={action} />
      </div>
    </section>
  );
}
