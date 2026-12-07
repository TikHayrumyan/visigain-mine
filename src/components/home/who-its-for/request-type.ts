"use server";

import { z } from "zod";
import { backendApiOrigin, backendSiteOrigin } from "@/lib/api/backend";
import { readBotToken } from "@/lib/turnstile";
import { waitlistRequestSchema, wordingEntriesSchema, type WaitlistState } from "@/lib/api/categories";

const SEND_LIMIT_MS = 8_000;

const errorSchema = z
  .object({
    error: z.object({ message_key: z.string() }).passthrough(),
  })
  .passthrough();

const EMAIL_FALLBACK = "Please enter a valid email address.";

function wordingNamespace(key: string): string {
  const name = key.split(".")[0];
  return name === "site" || name === "common" || name === "errors" ? name : "errors";
}

async function sentence(key: string, fallback: string): Promise<string> {
  try {
    const response = await fetch(`${backendApiOrigin()}/api/v1/wordings?locale=en&ns=${wordingNamespace(key)}`, {
      headers: { accept: "application/json", origin: backendSiteOrigin() },
      signal: AbortSignal.timeout(SEND_LIMIT_MS),
      next: { revalidate: 60 },
    });

    if (!response.ok) return fallback;

    const parsed = wordingEntriesSchema.safeParse(await response.json());

    return parsed.success ? parsed.data.entries[key]?.trim() || fallback : fallback;
  } catch {
    return fallback;
  }
}

/** Asks to be told when a business type is added. */
export async function requestBusinessType(_previous: WaitlistState, formData: FormData): Promise<WaitlistState> {
  const parsed = waitlistRequestSchema.safeParse({
    email: formData.get("email"),
    query: formData.get("query"),
    botToken: readBotToken(formData),
  });

  if (!parsed.success) {
    const tokenOnly = parsed.error.issues.every((issue) => issue.path[0] === "botToken");
    if (tokenOnly) {
      return {
        status: "refused",
        message: await sentence(
          "site.free_ai_check.we_could_not_confirm_that_you",
          "We could not confirm that you are a person. Please try once more.",
        ),
      };
    }
    return { status: "invalid", message: EMAIL_FALLBACK };
  }

  try {
    const response = await fetch(`${backendApiOrigin()}/api/v1/categories/waitlist`, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        origin: backendSiteOrigin(),
      },
      body: JSON.stringify({
        email: parsed.data.email,
        query: parsed.data.query,
        locale: "en",
        botToken: parsed.data.botToken,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(SEND_LIMIT_MS),
    });

    if (response.status === 201) {
      return { status: "done", email: parsed.data.email };
    }

    const code = errorSchema.safeParse(await response.json().catch(() => null));
    const key = code.success ? code.data.error.message_key : "";
    const emailError = key === "errors.contact.invalid_email" || key === "errors.contact.disposable_email";

    return {
      status: emailError ? "invalid" : "refused",
      message: key ? await sentence(key, EMAIL_FALLBACK) : EMAIL_FALLBACK,
    };
  } catch {
    return { status: "refused", message: EMAIL_FALLBACK };
  }
}
