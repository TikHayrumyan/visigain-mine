import { describe, expect, it } from "vitest";
import { gradeValues, initialGradeState, visibleError, type GradeState } from "@/components/scan/schema";

const answer: GradeState = {
  ...initialGradeState,
  status: "invalid",
  errors: { name: "Enter your business name.", email: "Enter a valid email, like you@yourbusiness.com." },
};

describe("visible field errors", () => {
  it("hides a server error the owner already changed, until the next answer", () => {
    const overrides = { answer, fields: { name: null } };

    expect(visibleError("name", overrides, answer)).toBeUndefined();
    expect(visibleError("email", overrides, answer)).toBe(answer.errors.email);

    const next: GradeState = { ...answer, errors: { name: "Still missing." } };
    expect(visibleError("name", overrides, next)).toBe("Still missing.");
  });
});

describe("grade form values", () => {
  it("reads the posted fields the same way for the check and the action", () => {
    const form = new FormData();
    form.set("mode", "place");
    form.set("name", "Shwrma Co");
    form.set("consent", "on");
    form.set("cf-turnstile-response", " token ");

    const values = gradeValues(form);

    expect(values.mode).toBe("place");
    expect(values.name).toBe("Shwrma Co");
    expect(values.consent).toBe(true);
    expect(values.marketing).toBe(false);
    expect(values.botToken).toBe("token");
    expect(values.message).toBe("");
  });
});
