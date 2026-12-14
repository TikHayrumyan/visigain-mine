import type { ReactNode } from "react";
import { HeroSurface } from "@/components/home/hero/hero-surface";

/** Characters finish inside the first 0.65s; the subtitle rises over the rest of the first second. */
const TYPE_WINDOW_MS = 650;

/**
 * The dark panel and the piece's own title. The panel grows with the title, the same way the about hero does.
 * The compact header watches it.
 */
export function ArticleHero({ title, meta, children }: { title: string; meta?: string; children?: ReactNode }) {
  return (
    <HeroSurface
      aria-labelledby="article-title"
      className="relative mx-2 mt-2 overflow-hidden rounded-panel-sm lg:m-0 lg:overflow-visible lg:rounded-none"
      panelClassName="absolute inset-0 overflow-hidden rounded-panel-sm bg-ink lg:inset-x-4 lg:rounded-panel"
    >
      <div
        data-theme="dark"
        className="relative z-10 flex min-h-full flex-col items-start px-4 pt-22.5 pb-12 lg:mx-auto lg:min-h-87.5 lg:w-full lg:max-w-360 lg:px-30 lg:pt-41 lg:pb-0"
      >
        <div className="flex w-full max-w-200 flex-col gap-4">
          <h1
            id="article-title"
            aria-label={title}
            className="font-display text-display-s whitespace-pre-wrap text-fg lg:text-display-m"
          >
            <span aria-hidden>
              {[...title].map((char, index) => (
                <span
                  key={`${char}-${index}`}
                  className="faq-char"
                  style={{ animationDelay: `${(index / Math.max(title.length, 1)) * TYPE_WINDOW_MS}ms` }}
                >
                  {char}
                </span>
              ))}
            </span>
          </h1>
          {meta ? <p className="faq-subtitle text-body-l text-muted">{meta}</p> : null}
          {children ? <div className="faq-subtitle max-w-200">{children}</div> : null}
        </div>
      </div>
    </HeroSurface>
  );
}
