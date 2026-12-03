import { describe, expect, it } from "vitest";
import { choiceView } from "@/lib/legal/choices";
import { historyLinks, legalHref, legalVersionParam, versionsFor } from "@/lib/legal/documents";
import { fillSlots, splitSlots } from "@/lib/legal/text";

const INDEX = [
  { version: "v3.19", slugs: ["terms", "privacy", "referrals"] },
  { version: "v3.18", slugs: ["privacy"] },
  { version: "draft", slugs: ["privacy"] },
  { version: "v3.17", slugs: ["terms"] },
];

describe("legal documents", () => {
  it("accepts an archive version and rejects anything else", () => {
    expect(legalVersionParam(undefined)).toBeNull();
    expect(legalVersionParam("v3.18")).toBe("v3.18");
    expect(legalVersionParam("v3")).toBe("v3");
    expect(legalVersionParam("  v3.2  ")).toBe("v3.2");
    expect(legalVersionParam("3.18")).toBe("invalid");
    expect(legalVersionParam("v3.18.1")).toBe("invalid");
    expect(legalVersionParam(["v3.18"])).toBe("invalid");
    expect(legalVersionParam("")).toBe("invalid");
  });

  it("lists archived versions of this document, except the one already open", () => {
    expect(versionsFor(INDEX, "privacy")).toEqual(["v3.19", "v3.18"]);
    expect(historyLinks(INDEX, "privacy", null)).toEqual(["v3.19", "v3.18"]);
    expect(historyLinks(INDEX, "privacy", "v3.18")).toEqual(["v3.19"]);
    expect(historyLinks(INDEX, "referrals", null)).toEqual(["v3.19"]);
  });

  it("keeps the current address free of a query", () => {
    expect(legalHref("privacy")).toBe("/privacy");
    expect(legalHref("privacy", "v3.18")).toBe("/privacy?version=v3.18");
  });
});

describe("legal wording slots", () => {
  it("splits a template around its slots", () => {
    expect(splitSlots("Version {value}, at {legal_route}.")).toEqual([
      { kind: "text", value: "Version " },
      { kind: "slot", name: "value" },
      { kind: "text", value: ", at " },
      { kind: "slot", name: "legal_route" },
      { kind: "text", value: "." },
    ]);
  });

  it("fills the archive sentence and leaves an unknown slot visible", () => {
    expect(fillSlots("{legal_titles}, version {value}", { legal_titles: "Privacy Policy", value: "v3.18" })).toBe(
      "Privacy Policy, version v3.18",
    );
    expect(fillSlots("Email {public_email}.", {})).toBe("Email {public_email}.");
  });
});

describe("privacy choices", () => {
  it("offers both answers until this browser has chosen", () => {
    expect(choiceView(null, false)).toEqual({
      sharing: "unset",
      analyticsOn: false,
      saved: false,
      canAgree: true,
      canOptOut: true,
    });
  });

  it("keeps one stored answer", () => {
    expect(choiceView("agree", false).canOptOut).toBe(true);
    expect(choiceView("agree", false).canAgree).toBe(false);
    expect(choiceView("agree", false).analyticsOn).toBe(true);
    expect(choiceView("opt_out", false)).toMatchObject({ sharing: "off", analyticsOn: false, canAgree: true });
  });

  it("does not offer agree while Global Privacy Control is on", () => {
    expect(choiceView("agree", true)).toMatchObject({ sharing: "gpc", canAgree: false, canOptOut: true, saved: false });
    expect(choiceView("opt_out", true)).toMatchObject({ canAgree: false, canOptOut: false, saved: true });
    expect(choiceView(null, true).analyticsOn).toBe(false);
  });
});
