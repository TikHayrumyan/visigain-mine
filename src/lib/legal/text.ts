export type TextPart = { kind: "text"; value: string } | { kind: "slot"; name: string };

const SLOT = /\{([a-z0-9_]+)\}/gi;

/** Splits a wording template into literal runs and `{slot}` names. */
export function splitSlots(template: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;

  for (const match of template.matchAll(SLOT)) {
    const index = match.index ?? 0;

    if (index > last) parts.push({ kind: "text", value: template.slice(last, index) });

    parts.push({ kind: "slot", name: match[1] ?? "" });
    last = index + match[0].length;
  }

  if (last < template.length) parts.push({ kind: "text", value: template.slice(last) });

  return parts;
}

/** Fills `{slot}` markers. A missing slot stays visible as `{name}` so a gap is obvious. */
export function fillSlots(template: string, slots: Record<string, string>): string {
  return splitSlots(template)
    .map((part) => (part.kind === "text" ? part.value : (slots[part.name] ?? `{${part.name}}`)))
    .join("");
}
