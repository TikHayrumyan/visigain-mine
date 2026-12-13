import { describe, expect, it } from "vitest";
import { categoryPrefill } from "@/lib/api/places";
import { gradeView, type Scan } from "@/lib/api/scan-status";

const TYPES = ["Restaurant", "Med spa", "Cafe"];

const scan = {
  status: "ready",
  lead: { name: "Shwrma Co", domain: "www.shwrma.com", category: "Restaurant" },
  grade: {
    standard: "1.10.2",
    measuredAt: "2026-11-28T05:20:17.806Z",
    business: { name: null, domain: "shwrma.com" },
    grade: { letter: "D", score: 43.3, average: null },
    areas: [{ name: "Findability", score: 76.2 }],
    summary: {
      biggest: { title: "Online booking or inquiry form available", summary: "No booking form." },
      easyWin: {
        title: "Written testimonials present and attributed",
        summary: "Testimonials on site: 0.",
        fix: "Attribute every testimonial.",
      },
      more: [
        { title: "Retargeting infrastructure in place", effort: "medium", diy: false },
        { title: "Structured data present and valid for the organization", effort: "medium", diy: false },
      ],
    },
  },
  directoryCount: {
    ready: true,
    text: {
      key: "site.scan.directory_count.other",
      params: { found: 14, total: 19, date: "2026-12-06T12:34:54.106Z" },
    },
  },
  fixesShown: [
    {
      title: "Hours and location visible on the site",
      area: "Experience",
      why: "biggest",
      fix: "Publish hours.",
      effort: "low",
      diy: true,
    },
  ],
  checklist: [
    { title: "Site is crawlable", area: "Findability", state: "pass", locked: false },
    { title: "Structured data present", area: "Findability", state: "fail", locked: true },
  ],
  lockedFixCount: 16,
  website: { https: "pass", schema: "fail" },
  aiCrawlers: { state: "pass" },
  napMatch: { name: "not_measured", address: "not_measured", phone: "not_measured" },
  profileCompleteness: null,
  pageSpeed: { loadTimeSeconds: 1.4 },
  mapRank: null,
  aiSample: null,
  competitor: null,
} as Scan;

describe("category prefill", () => {
  it("uses the exact match and hides suggestions", () => {
    expect(
      categoryPrefill(
        [
          { profile: "dentist", name: "dentist", match: "exact" },
          { name: "cafe", match: "suggested" },
        ],
        ["Dentist", "Cafe"],
      ),
    ).toEqual({ exact: "Dentist", suggested: [] });
  });

  it("shows up to three suggestions when there is no exact match", () => {
    expect(
      categoryPrefill(
        [
          { name: "Cafe", match: "suggested" },
          { name: "Med spa", match: "suggested" },
          { name: "Restaurant", match: "suggested" },
          { name: "Bakery", match: "suggested" },
        ],
        TYPES,
      ),
    ).toEqual({ exact: "", suggested: ["Cafe", "Med spa", "Restaurant"] });
  });
});

describe("ready grade", () => {
  it("keeps the measurements that arrived with the scan", () => {
    const view = gradeView(scan, {
      "site.scan.directory_count.other":
        "We found your business on {found} of the {total} directories we check, in the 4 weeks to {date}.",
    });

    expect(view?.letter).toBe("D");
    expect(view?.score).toBe("43.3");
    expect(view?.fixes.map((item) => item.title)).toEqual([
      "Needs work: Hours and location visible on the site",
      "Needs work: Online booking or inquiry form available",
      "Needs work: Written testimonials present and attributed",
    ]);
    expect(view?.fixes[0]?.why).toBe("Your biggest finding");
    expect(view?.more.map((item) => item.title)).toEqual([
      "Needs work: Retargeting infrastructure in place",
      "Needs work: Structured data present and valid for the organization",
    ]);
    expect(view?.checks).toHaveLength(2);
    expect(view?.website.map((item) => item.label)).toEqual(["HTTPS", "Structured data"]);
    expect(view?.speed).toBe("1.4");
    expect(view?.crawlers).toBe("pass");
    expect(view?.lockedFixes).toBe("16 more fixes, in order, with evidence, in the Full Report");
    expect(view?.map).toBeNull();
    expect(view?.ai).toBeNull();
    expect(view?.directory).toContain("Dec 6, 2026");
    expect(view?.directory).not.toContain("T12:34:54");
  });

  it("shows the open line above the action heading", () => {
    const view = gradeView(
      {
        ...scan,
        fixesShown: [
          {
            title: "Mobile load time",
            why: "easiest",
            heading: {
              en: "Ask for recent reviews",
              open: { en: "Hours and location are missing from the site" },
            },
          },
        ],
        grade: { ...scan.grade, summary: {} },
      },
      {},
    );

    expect(view?.fixes[0]).toMatchObject({
      open: "Hours and location are missing from the site",
      title: "Ask for recent reviews",
    });
  });
});
