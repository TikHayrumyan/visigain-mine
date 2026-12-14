import { describe, expect, it } from "vitest";
import { linkPath, pageType } from "@/lib/track";

describe("pageType", () => {
  it("names the public pages", () => {
    expect(pageType("/")).toBe("home");
    expect(pageType("/pricing")).toBe("pricing");
    expect(pageType("/scan")).toBe("scan");
    expect(pageType("/scan/waiting")).toBe("waiting");
    expect(pageType("/scan/result")).toBe("result");
    expect(pageType("/blog/what-is-ai-visibility")).toBe("blog");
  });
});

describe("linkPath", () => {
  it("drops the query string and keeps a same-site path", () => {
    expect(linkPath("/scan?name=Silverleaf", "https://visigain.com")).toBe("/scan");
    expect(linkPath("https://visigain.com/signin?next=/dashboard/buy", "https://visigain.com")).toBe("/signin");
    expect(linkPath("https://cal.com/visigain/discovery?utm=1", "https://visigain.com")).toBe(
      "https://cal.com/visigain/discovery",
    );
    expect(linkPath("mailto:owner@example.com?subject=Grade", "https://visigain.com")).toBe("mailto:owner@example.com");
  });
});
