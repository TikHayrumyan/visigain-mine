import "server-only";

import { z } from "zod";
import { backendFetch } from "./backend-fetch";

const TIMEOUT_MS = 2_500;

/** English until a Spanish locale exists. Then this follows the visitor. */
export const FAQ_LOCALE = "en";

const faqSchema = z
  .object({
    items: z.array(z.object({ id: z.string().min(1), q: z.string().min(1), a: z.string().min(1) }).passthrough()),
  })
  .passthrough();

export type FaqEntry = {
  id: string;
  question: string;
  answer: string;
};

/** Published questions. `homepage` is the home list; omit it for every question on /faq. */
export async function liveFaq(page?: "homepage"): Promise<readonly FaqEntry[] | null> {
  const params = new URLSearchParams();
  if (page) params.set("page", page);
  params.set("locale", FAQ_LOCALE);

  try {
    const response = await backendFetch(`/api/v1/faq?${params}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });

    if (!response.ok) return null;

    const parsed = faqSchema.safeParse(await response.json());

    if (!parsed.success) return null;

    return parsed.data.items.map((item) => ({ id: item.id, question: item.q, answer: item.a }));
  } catch {
    return null;
  }
}
