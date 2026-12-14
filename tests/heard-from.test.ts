import { describe, expect, it } from "vitest";
import { heardFromChoices } from "@/lib/api/places";

const field = {
  label: "site.heard_from.label",
  options: [
    { value: "google", label: "site.heard_from.google" },
    { value: "friend", label: "site.heard_from.friend" },
  ],
};

describe("heardFromChoices", () => {
  it("resolves the label keys and keeps an object only when it is present", () => {
    const sentences: Record<string, string> = {
      "site.heard_from.label": "How did you hear about us? (optional)",
      "site.heard_from.google": "Google",
      "site.heard_from.friend": "A friend",
    };

    expect(heardFromChoices(null, (key) => sentences[key] ?? "")).toBeNull();
    expect(heardFromChoices(field, (key) => sentences[key] ?? "")).toEqual({
      label: "How did you hear about us? (optional)",
      options: [
        { value: "google", label: "Google" },
        { value: "friend", label: "A friend" },
      ],
    });
  });
});
