import "server-only";

import { z } from "zod";
import { backendApiOrigin, backendSiteOrigin, visitorSiteOrigin } from "./backend";
import type { CheckFailure, KnownCrawler } from "@/lib/free-tools/result";

const TIMEOUT_MS = 2_500;

/** Public production key. The documented fallback when the catalogue cannot be read. */
const SITE_KEY = "0x4AAAAAAGIGKpR2GPqEu9hE";

const crawlerSchema = z
  .object({
    token: z.string().trim().min(1),
    operator: z.string().trim().min(1).optional(),
    userInitiated: z.boolean().optional(),
  })
  .passthrough();

const catalogueSchema = z
  .object({
    bot: z
      .object({
        siteKey: z.string().min(1),
        actions: z
          .object({
            aiCrawlers: z.string().min(1).optional(),
            businessProfile: z.string().min(1).optional(),
          })
          .optional(),
      })
      .passthrough(),
    aiCrawlers: z
      .object({
        available: z.boolean().optional(),
        crawlers: z.array(z.unknown()).optional(),
      })
      .optional(),
    businessProfile: z
      .object({
        enabled: z.boolean().optional(),
        available: z.boolean().optional(),
        attribution: z.string().optional(),
      })
      .optional(),
  })
  .passthrough();

export type FreeToolsCatalogue = {
  siteKey: string;
  crawlerAction: string;
  profileAction: string;
  crawlersAvailable: boolean;
  profileAvailable: boolean;
  attribution: string | null;
  crawlers: readonly KnownCrawler[];
};

const FALLBACK: FreeToolsCatalogue = {
  siteKey: SITE_KEY,
  crawlerAction: "free_tool_ai_crawlers",
  profileAction: "free_tool_business_profile",
  crawlersAvailable: true,
  profileAvailable: true,
  attribution: "google_maps",
  crawlers: [],
};

/** `GET /free-tools`: the Turnstile key, whether each check is on, and the crawler names. */
export async function freeTools(): Promise<FreeToolsCatalogue> {
  try {
    const response = await fetch(`${backendApiOrigin()}/api/v1/free-tools`, {
      headers: { accept: "application/json", origin: backendSiteOrigin() },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: 60 },
    });

    if (!response.ok) return FALLBACK;

    const parsed = catalogueSchema.safeParse(await response.json());

    if (!parsed.success) return FALLBACK;

    const crawlers = (parsed.data.aiCrawlers?.crawlers ?? []).flatMap((item) => {
      const row = crawlerSchema.safeParse(item);

      if (!row.success) return [];

      return [
        {
          token: row.data.token,
          operator: row.data.operator ?? "",
          userInitiated: row.data.userInitiated ?? false,
        },
      ];
    });

    return {
      siteKey: parsed.data.bot.siteKey,
      crawlerAction: parsed.data.bot.actions?.aiCrawlers || FALLBACK.crawlerAction,
      profileAction: parsed.data.bot.actions?.businessProfile || FALLBACK.profileAction,
      crawlersAvailable: parsed.data.aiCrawlers?.available !== false,
      profileAvailable:
        parsed.data.businessProfile?.enabled !== false && parsed.data.businessProfile?.available !== false,
      attribution: parsed.data.businessProfile?.attribution ?? null,
      crawlers,
    };
  } catch {
    return FALLBACK;
  }
}

const SEND_LIMIT_MS = 8_000;

const errorSchema = z
  .object({
    error: z
      .object({
        code: z.string().optional(),
        message_key: z.string().optional(),
      })
      .passthrough(),
  })
  .passthrough();

function failureOf(status: number, code: string, key: string): CheckFailure {
  if (code === "bot_refused" || key.endsWith("we_could_not_confirm_that_you")) return "person";
  if (code === "invalid_domain" || key.endsWith("that_doesn_t_look_like_a")) return "website";
  if (code === "site_unreachable" || key.endsWith("site_unreachable")) return "unreachable";
  if (status === 429 || code === "rate_limited") return "rate";
  if (code === "invalid_state" || code === "invalid_form") return "form";
  if (status === 503 || code === "unavailable" || code === "bot_unavailable") return "unavailable";

  return "failed";
}

/** Posts one free-tool check. The caller already checked the honeypot and the token. */
export async function postFreeTool(
  path: "/api/v1/free-tools/ai-crawlers" | "/api/v1/free-tools/business-profile",
  body: Record<string, string>,
): Promise<{ ok: true; body: unknown } | { ok: false; failure: CheckFailure }> {
  try {
    const response = await fetch(`${backendApiOrigin()}${path}`, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        origin: await visitorSiteOrigin(),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(SEND_LIMIT_MS),
      cache: "no-store",
    });

    const json: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      const parsed = errorSchema.safeParse(json);
      const code = parsed.success ? (parsed.data.error.code ?? "") : "";
      const key = parsed.success ? (parsed.data.error.message_key ?? "") : "";

      return { ok: false, failure: failureOf(response.status, code, key) };
    }

    return { ok: true, body: json };
  } catch {
    return { ok: false, failure: "failed" };
  }
}
