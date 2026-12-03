import { describe, expect, it } from "vitest";
import { failureMessage } from "@/lib/free-tools/failure";
import { completenessLine, gradeHref, itemLabel, readCrawlerResult, readProfileResult } from "@/lib/free-tools/result";
import { websiteAddress } from "@/lib/free-tools/website";

const COPY = {
  websiteInvalid: "website",
  person: "person",
  siteUnreachable: "unreachable",
  rate: "rate",
  unavailable: "unavailable",
  invalidForm: "form",
  failed: "failed",
};

describe("website address", () => {
  it("adds https to a bare host and keeps an existing scheme", () => {
    expect(websiteAddress("  yourbusiness.com ")).toBe("https://yourbusiness.com");
    expect(websiteAddress("http://yourbusiness.com/path")).toBe("http://yourbusiness.com/path");
  });

  it("rejects a blank, a space, or a host with no dot", () => {
    expect(websiteAddress("")).toBeNull();
    expect(websiteAddress("not a url")).toBeNull();
    expect(websiteAddress("localhost")).toBeNull();
    expect(websiteAddress("https://user:pass@yourbusiness.com")).toBeNull();
  });
});

describe("crawler result", () => {
  it("reads the documented fields and fills a crawler name from the catalogue", () => {
    const result = readCrawlerResult(
      {
        robots: { status: "missing" },
        page: { directives: ["noai", ""] },
        crawlers: [{ token: "GPTBot", access: "allowed" }],
        summary: "Most crawlers may read it.",
        freeGrade: { domain: "yourbusiness.com" },
      },
      [{ token: "GPTBot", operator: "OpenAI", userInitiated: false }],
    );

    expect(result).toMatchObject({
      robots: "missing",
      directives: ["noai"],
      summary: "Most crawlers may read it.",
      domain: "yourbusiness.com",
      crawlers: [{ token: "GPTBot", operator: "OpenAI", access: "allowed", userInitiated: false }],
    });
  });

  it("rejects a list whose rows have no access value", () => {
    expect(readCrawlerResult({ crawlers: [{ token: "GPTBot" }] })).toBeNull();
  });
});

describe("profile result", () => {
  it("reads the checklist and the grade handoff", () => {
    const result = readProfileResult({
      items: [
        { id: "phone", state: "present", value: "(747) 000-0000" },
        { id: "photos", state: "missing", value: 2 },
        { id: "description", state: "unknown", value: null },
      ],
      completeness: { present: 1, checked: 3 },
      freeGrade: { placeId: "ChIJ", selection: "selection-token" },
    });

    expect(result?.items).toEqual([
      { id: "phone", state: "present", value: "(747) 000-0000" },
      { id: "photos", state: "missing", value: "2" },
      { id: "description", state: "unknown", value: "" },
    ]);
    expect(result?.present).toBe(1);
    expect(result?.placeId).toBe("ChIJ");
    expect(completenessLine("[present] of [checked] items present", 1, 3)).toBe("1 of 3 items present");
    expect(itemLabel("phone", { phone: "Phone number" })).toBe("Phone number");
    expect(itemLabel("other", { phone: "Phone number" })).toBe("other");
  });

  it("builds the grade link from a held selection, or from a domain", () => {
    expect(gradeHref({ placeId: "ChIJ", selection: "sel", name: "Aloha" })).toBe(
      "/scan?place=ChIJ&selection=sel&name=Aloha",
    );
    expect(gradeHref({ domain: "yourbusiness.com" })).toBe("/scan?website=yourbusiness.com");
    expect(gradeHref({})).toBeNull();
  });
});

describe("check failure", () => {
  it("uses the sentence for that refusal", () => {
    expect(failureMessage("person", COPY)).toBe("person");
    expect(failureMessage("failed", COPY)).toBe("failed");
  });
});
