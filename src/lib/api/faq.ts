import "server-only";

import { z } from "zod";
import { backendFetch } from "./backend-fetch";

const TIMEOUT_MS = 2_500;

const faqSchema = z
  .object({
    items: z.array(z.object({ q: z.string().min(1), a: z.string().min(1) }).passthrough()).min(1),
  })
  .passthrough();

export type FaqEntry = {
  question: string;
  answer: string;
};

/** Published questions for /faq. A failure leaves the page on its design copy. */
export async function liveFaq(): Promise<readonly FaqEntry[] | null> {
  try {
    const response = await backendFetch("/api/v1/faq", { signal: AbortSignal.timeout(TIMEOUT_MS) });

    if (!response.ok) return null;

    const parsed = faqSchema.safeParse(await response.json());

    if (!parsed.success) return null;

    return parsed.data.items.map((item) => ({ question: item.q, answer: item.a }));
  } catch {
    return null;
  }
}
