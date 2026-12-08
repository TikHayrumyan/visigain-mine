import { describe, expect, it } from "vitest";
import { waitingParts, type Scan } from "@/lib/api/scan-status";

const entries = {
  "common.shared.you_re_number_in_line_your": "You're number [N] in line. Your scan should start by about [time].",
  "site.scan.your_website": "Your website",
  "site.home.your_google_listing_and_maps": "Your Google listing and maps",
  "site.home_brand.ai_assistants": "AI assistants",
  "site.scan.we_have_more_scans_than_we":
    "We have more scans than we can run today. Yours is in line and should start by [Oct 8, 2026, 9:15 PM PT]. We'll email your grade when it's ready.",
};

function scan(partial: Partial<Scan> & Pick<Scan, "status">): Scan {
  return partial as Scan;
}

describe("waiting parts", () => {
  it("fills the bar from the measuring phase", () => {
    const parts = waitingParts(scan({ status: "running", phase: "evaluate" }), entries);
    expect(parts.progress).toBe(67);
    expect(parts.steps.map((step) => [step.label, step.state])).toEqual([
      ["Your website", "done"],
      ["Your Google listing and maps", "current"],
      ["AI assistants", "upcoming"],
    ]);
  });

  it("shows the queue place and leaves the bar empty before measuring starts", () => {
    const parts = waitingParts(
      scan({
        status: "unknown",
        queue: { position: 3, estimatedStartAt: "2026-11-26T22:10:00Z" },
      }),
      entries,
    );
    expect(parts.progress).toBe(0);
    expect(parts.steps).toEqual([]);
    expect(parts.queue).toBe("You're number 3 in line. Your scan should start by about Nov 26, 2026, 2:10 PM PT.");
  });

  it("uses the start-by sentence when the scan has a start time and no place in line", () => {
    const parts = waitingParts(scan({ status: "running", startsBy: "2026-11-26T22:10:00Z" }), entries);
    expect(parts.queue).toBe(
      "We have more scans than we can run today. Yours is in line and should start by Nov 26, 2026, 2:10 PM PT. We'll email your grade when it's ready.",
    );
  });
});
