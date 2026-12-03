/** The contact page's topic chip, as a link. Active is the filled ink state. */
export function blogChipClass(active: boolean): string {
  return `inline-flex items-center rounded-full border px-3.5 py-2 text-body-m no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
    active ? "border-ink bg-ink text-surface" : "border-line bg-surface text-fg hover:bg-surface-subtle"
  }`;
}
