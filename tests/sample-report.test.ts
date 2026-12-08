import { describe, expect, it } from "vitest";
import { sampleReportView } from "@/lib/sample-report";

const entries = { "site.grade.average_label": "{city} {category} average" };

const body = {
  standard: "1.13.0",
  measuredAt: "2026-12-04T03:00:00Z",
  grade: {
    letter: "C",
    score: 58.4,
    average: {
      label: { key: "site.grade.average_label", params: { category: "plumbers", city: "Los Angeles" } },
      value: "56.3",
      below: false,
    },
  },
  areas: [
    { name: "Findability", score: 61.2 },
    { name: "Credibility", score: 54 },
    { name: "Experience", score: 70.1 },
    { name: "Evidence", score: 38.5 },
    { name: "Reach", score: null },
  ],
  fixes: [{ text: "Reply to every Google review from the last 90 days.", effort: "an afternoon", diy: true }],
  findings: [
    { title: "Owner responds to reviews", evidence: "3 of the last 41 reviews have a reply.", fix: "Reply.", why: "Buyers use this." },
    {
      title: "NAP consistency",
      evidence: "Two different phone numbers are in use.",
      items: ["Website: (310) 555-0101", "Google profile: (310) 555-0199", "Yelp: (310) 555-0101"],
      fix: "Use one phone number.",
      why: "Buyers use this.",
    },
    { title: "Cited in ChatGPT", evidence: "Not named.", items: [], fix: "Publish a page.", why: "Buyers use this." },
    { title: "Largest Contentful Paint", evidence: "4.8 seconds.", items: [], fix: "Compress images.", why: "Buyers use this." },
    {
      title: "Present on the core directories",
      evidence: "Missing from 2 of 6 directories.",
      items: ["Apple Maps", "Bing Places"],
      fix: "Claim the listings.",
      why: "Buyers use this.",
    },
    { title: "Service schema", evidence: "4 of 6 service pages.", items: [], fix: "Add Service data.", why: "Buyers use this." },
  ],
};

describe("sample report", () => {
  it("fills the existing cards from the report fields", () => {
    const report = sampleReportView(body, entries);

    expect(report?.letter).toBe("C");
    expect(report?.score).toBe("58.4");
    expect(report?.average).toEqual({
      label: "Los Angeles plumbers average",
      value: "56.3",
      mark: "2.1 above",
      above: true,
    });
    expect(report?.scanned).toBe("Visigain Standard 1.13.0, scanned Dec 3, 2026, 7:00 PM PT.");
    expect(report?.areas.map((area) => [area.name, area.score, area.bar])).toEqual([
      ["Findability", 61.2, "bg-grade-c"],
      ["Credibility", 54, "bg-grade-c"],
      ["Experience", 70.1, "bg-green"],
      ["Evidence", 38.5, "bg-grade-d"],
      ["Reach", undefined, undefined],
    ]);
    expect(report?.fixes[0]).toEqual({
      fix: "Reply to every Google review from the last 90 days.",
      effort: "An afternoon",
      yourself: true,
    });
    expect(report?.findings[1]?.evidence).toEqual([
      { source: "Website", value: "(310) 555-0101" },
      { source: "Google profile", value: "(310) 555-0199" },
      { source: "Yelp", value: "(310) 555-0101" },
    ]);
    expect(report?.findings[4]?.evidence).toEqual([
      { source: "Apple Maps", value: "" },
      { source: "Bing Places", value: "" },
    ]);
    expect(report?.findings).toHaveLength(6);
  });
});
