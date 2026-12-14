import { describe, expect, it } from "vitest";
import { GUIDE_PAGES } from "@/content/guides";
import { fillPrices, guideFaqLd, presentGuide } from "@/lib/guides/parse";

describe("guide pages", () => {
  it("publishes the four solutions and seven features, in menu order", () => {
    expect(GUIDE_PAGES.map((page) => page.path)).toEqual([
      "/solutions/free-scan",
      "/solutions/full-report",
      "/solutions/monitoring",
      "/solutions/growth",
      "/features/google-listing",
      "/features/search-map",
      "/features/website-health",
      "/features/reviews",
      "/features/competitors",
      "/features/ai-answers",
      "/features/claude-chatgpt",
    ]);
    expect(GUIDE_PAGES.find((page) => page.path === "/features/search-map")?.group).toBe("Get found");
    expect(GUIDE_PAGES.find((page) => page.path === "/features/reviews")?.group).toBe("Reputation");
    expect(GUIDE_PAGES.find((page) => page.path === "/features/ai-answers")?.group).toBe("AI visibility");
  });

  it("keeps a not-yet-live sentence out of the page", () => {
    const health = GUIDE_PAGES.find((page) => page.path === "/features/website-health");
    const claude = GUIDE_PAGES.find((page) => page.path === "/features/claude-chatgpt");

    expect(health?.questions.some((item) => item.question === "What if I don't have a website?")).toBe(false);
    expect(claude?.body).not.toContain("Visigain Standard");
    expect(claude?.body).toContain("Ask about your Visibility Grade");
    expect(JSON.stringify(GUIDE_PAGES)).not.toContain("VERIFIED");
  });

  it("writes a live price into the sentence and leaves the sentence out when the price is missing", () => {
    const report = GUIDE_PAGES.find((page) => page.path === "/solutions/full-report");
    expect(report).toBeDefined();
    if (!report) return;

    const priced = presentGuide(report, { fullReport: "$99", monitoring: "$49" });
    const missing = presentGuide(report, { fullReport: null, monitoring: null });

    expect(priced.lead).toContain("one-time purchase of $99");
    expect(priced.lead).toContain("comprehensive assessment");
    expect(missing.lead).not.toContain("{price:");
    expect(missing.lead).not.toContain("one-time purchase");
    expect(fillPrices("No. You pay {price:full_report} once.", { fullReport: null, monitoring: null })).toBe("No.");
  });

  it("builds FAQPage from the questions that are shown", () => {
    const scan = GUIDE_PAGES.find((page) => page.path === "/solutions/free-scan");
    const data = guideFaqLd(scan?.questions ?? []);
    const entities = data.mainEntity as { name: string }[];

    expect(data["@type"]).toBe("FAQPage");
    expect(entities[0]?.name).toBe("Is the Free Visibility Scan really free?");
  });
});
