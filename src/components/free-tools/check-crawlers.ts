"use server";

import { freeTools, postFreeTool } from "@/lib/api/free-tools";
import { readBotToken } from "@/lib/turnstile";
import { readCrawlerResult, type CheckFailure, type CrawlerResult } from "@/lib/free-tools/result";
import { websiteAddress } from "@/lib/free-tools/website";

type CrawlerCheck = { status: "ready"; result: CrawlerResult } | { status: CheckFailure };

/** Reads robots.txt and the home page. A filled honeypot is refused here. */
export async function checkCrawlers(_previous: CrawlerCheck | null, formData: FormData): Promise<CrawlerCheck> {
  if (String(formData.get("message") ?? "").trim()) return { status: "person" };

  const website = websiteAddress(String(formData.get("website") ?? ""));

  if (!website) return { status: "website" };

  const botToken = readBotToken(formData);

  if (!botToken) return { status: "person" };

  const [posted, catalogue] = await Promise.all([
    postFreeTool("/api/v1/free-tools/ai-crawlers", { website, botToken }),
    freeTools(),
  ]);

  if (!posted.ok) return { status: posted.failure };

  const result = readCrawlerResult(posted.body, catalogue.crawlers);

  return result ? { status: "ready", result } : { status: "failed" };
}
