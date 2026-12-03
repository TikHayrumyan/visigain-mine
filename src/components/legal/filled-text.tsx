import type { ReactNode } from "react";
import { splitSlots } from "@/lib/legal/text";

/** A wording template with a React node in each `{slot}`. */
export function FilledText({ template, slots }: { template: string; slots: Record<string, ReactNode> }) {
  return splitSlots(template).map((part, index) =>
    part.kind === "text" ? (
      <span key={index}>{part.value}</span>
    ) : (
      <span key={index}>{slots[part.name] ?? `{${part.name}}`}</span>
    ),
  );
}
