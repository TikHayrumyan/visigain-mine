"use server";

import { z } from "zod";
import { postFreeTool } from "@/lib/api/free-tools";
import { readBotToken } from "@/lib/turnstile";
import { readProfileResult, type CheckFailure, type ProfileResult } from "@/lib/free-tools/result";

const pickSchema = z.object({
  placeId: z.string().trim().min(1).max(300),
  sessionToken: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/),
  botToken: z.string().trim().min(1),
});

type ProfileCheck = { status: "ready"; result: ProfileResult } | { status: CheckFailure };

/** Checks the public Google listing for the picked place. A filled honeypot is refused here. */
export async function checkProfile(_previous: ProfileCheck | null, formData: FormData): Promise<ProfileCheck> {
  if (String(formData.get("message") ?? "").trim()) return { status: "person" };

  const parsed = pickSchema.safeParse({
    placeId: formData.get("placeId"),
    sessionToken: formData.get("sessionToken"),
    botToken: readBotToken(formData),
  });

  if (!parsed.success) {
    const missingToken = parsed.error.issues.some((issue) => issue.path[0] === "botToken");
    return { status: missingToken ? "person" : "form" };
  }

  const posted = await postFreeTool("/api/v1/free-tools/business-profile", parsed.data);

  if (!posted.ok) return { status: posted.failure };

  const result = readProfileResult(posted.body);

  return result ? { status: "ready", result } : { status: "failed" };
}
