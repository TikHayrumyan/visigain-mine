import { describe, expect, it } from "vitest";
import { blogHref, metaLine, publishedLabel, readingLabel } from "@/components/blog/format";

describe("blog format", () => {
  it("prints the publication date in UTC", () => {
    expect(publishedLabel("2026-10-20T16:00:00Z")).toBe("October 20, 2026");
    expect(publishedLabel(null)).toBeNull();
    expect(publishedLabel("not-a-date")).toBeNull();
  });

  it("prints a reading time only from one minute up", () => {
    expect(readingLabel(0)).toBeNull();
    expect(readingLabel(0.4)).toBeNull();
    expect(readingLabel(1)).toBe("1 min read");
    expect(readingLabel(1.4)).toBe("1 min read");
    expect(readingLabel(4)).toBe("4 min read");
    expect(readingLabel(null)).toBeNull();
  });

  it("joins the meta line and skips blanks", () => {
    expect(metaLine(["Definitions", null, "4 min read"])).toBe("Definitions · 4 min read");
    expect(metaLine(["", "  "])).toBe("");
  });

  it("keeps the article address and the active filters", () => {
    expect(blogHref()).toBe("/articles");
    expect(blogHref({ category: "Definitions" })).toBe("/articles?category=Definitions");
    expect(blogHref({ tag: "ai answers", cursor: "cursor-2" })).toBe("/articles?tag=ai+answers&cursor=cursor-2");
  });
});
