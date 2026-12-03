/** The list's place while the articles are still being read. The hero and the closing scan are already visible. */
export function BlogIndexFallback() {
  return (
    <section aria-hidden className="bg-bg pt-16 lg:pt-30">
      <div className="mx-auto flex w-full max-w-360 flex-col gap-10 px-5 lg:gap-12 lg:px-30">
        <div className="flex flex-col gap-4">
          <div className="h-5 w-28 animate-pulse rounded bg-line" />
          <div className="h-10 w-full max-w-140 animate-pulse rounded bg-line" />
        </div>
        <div className="h-36 max-w-200 animate-pulse rounded-panel-sm border border-line bg-surface" />
      </div>
    </section>
  );
}
