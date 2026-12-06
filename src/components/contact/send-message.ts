"use server";

import { z } from "zod";
import { backendApiOrigin, visitorSiteOrigin } from "@/lib/api/backend";
import { CONTACT_PERSON } from "@/lib/api/contact-bot";
import { wordingSentence } from "@/lib/api/wording";
import {
  contactSchema,
  FIELD_ERROR,
  fieldErrors,
  firstName,
  initialContactState,
  type ContactFormState,
  type FieldName,
} from "./schema";

/** A handoff that never settles becomes the failed state. */
const SEND_LIMIT_MS = 8_000;

/** Rule 3: a body that is not the error JSON uses this sentence. */
const GLOBAL_ERROR = "errors.global_error.something_went_wrong_on_our_side";
const GLOBAL_FALLBACK = "Something went wrong on our side. Please try again.";

const contactErrorSchema = z
  .object({
    error: z
      .object({
        code: z.string().optional(),
        message_key: z.string().optional(),
      })
      .passthrough(),
  })
  .passthrough();

const FIELD_BY_CODE: Record<string, FieldName> = {
  invalid_name: "name",
  invalid_email: "email",
  disposable_email: "email",
  invalid_message: "message",
};

type PostResult =
  | { kind: "sent" }
  | { kind: "field"; field: FieldName }
  | { kind: "refused" }
  | { kind: "failed"; message: string | null };

function read(formData: FormData) {
  return {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    message: String(formData.get("message") ?? ""),
    topic: String(formData.get("topic") ?? ""),
    website: String(formData.get("website") ?? ""),
    botToken: String(formData.get("cf-turnstile-response") ?? ""),
  };
}

async function personSentence(): Promise<string> {
  return wordingSentence("site.free_ai_check.we_could_not_confirm_that_you", CONTACT_PERSON);
}

/** The sentence for `message_key`. A missing or unknown body uses the global error sentence. */
async function failedSentence(key: string): Promise<string> {
  if (key) {
    const sentence = await wordingSentence(key, "");
    if (sentence) return sentence;
  }
  return wordingSentence(GLOBAL_ERROR, GLOBAL_FALLBACK);
}

/** Posts the message. Topic stays on the page; the API does not accept it yet. */
async function postContact(input: {
  name: string;
  email: string;
  message: string;
  website: string;
  botToken: string;
}): Promise<PostResult> {
  const response = await fetch(`${backendApiOrigin()}/api/v1/contact`, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      origin: await visitorSiteOrigin(),
    },
    body: JSON.stringify({
      name: input.name,
      email: input.email,
      message: input.message,
      website: input.website,
      botToken: input.botToken,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(SEND_LIMIT_MS),
  });

  if (response.status === 204) return { kind: "sent" };

  const parsed = contactErrorSchema.safeParse(await response.json().catch(() => null));
  const code = parsed.success ? (parsed.data.error.code ?? "") : "";
  const key = parsed.success ? (parsed.data.error.message_key ?? "") : "";

  if (code === "bot_refused" || code === "invalid_state") return { kind: "refused" };

  if (response.status === 422) {
    const field = FIELD_BY_CODE[code];
    if (field) return { kind: "field", field };
  }

  return { kind: "failed", message: await failedSentence(key) };
}

function kept(
  previous: ContactFormState,
  values: ContactFormState["values"],
  topic: ContactFormState["topic"],
  status: ContactFormState["status"],
  errors: ContactFormState["errors"],
  formMessage: string | null,
): ContactFormState {
  return {
    status,
    errors,
    formMessage,
    values,
    topic,
    sent: null,
    generation: previous.generation,
  };
}

/** Sends the contact form. `intent=reset` brings back an empty form and keeps the topic. */
export async function sendContactMessage(previous: ContactFormState, formData: FormData): Promise<ContactFormState> {
  if (formData.get("intent") === "reset") {
    const topic = contactSchema.shape.topic.safeParse(formData.get("topic"));
    return {
      ...initialContactState,
      topic: topic.success ? topic.data : previous.topic,
      generation: previous.generation + 1,
    };
  }

  const raw = read(formData);
  const topic = contactSchema.shape.topic.safeParse(raw.topic);
  const keptTopic = topic.success ? topic.data : previous.topic;
  const values = { name: raw.name, email: raw.email, message: raw.message, topic: keptTopic };
  const parsed = contactSchema.safeParse(raw);

  if (!parsed.success) {
    return kept(previous, values, keptTopic, "invalid", fieldErrors(parsed.error), null);
  }

  if (!raw.botToken.trim()) {
    return kept(previous, parsed.data, parsed.data.topic, "refused", {}, await personSentence());
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  let result: PostResult;
  try {
    result = await Promise.race([
      postContact({
        name: parsed.data.name,
        email: parsed.data.email,
        message: parsed.data.message,
        website: raw.website,
        botToken: raw.botToken,
      }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), SEND_LIMIT_MS);
      }),
    ]);
  } catch {
    result = { kind: "failed", message: await failedSentence("") };
  } finally {
    if (timer) clearTimeout(timer);
  }

  if (result.kind === "sent") {
    return {
      status: "sent",
      errors: {},
      formMessage: null,
      values: null,
      topic: parsed.data.topic,
      sent: { name: firstName(parsed.data.name), email: parsed.data.email },
      generation: previous.generation,
    };
  }

  if (result.kind === "field") {
    return kept(
      previous,
      parsed.data,
      parsed.data.topic,
      "invalid",
      { [result.field]: FIELD_ERROR[result.field] },
      null,
    );
  }

  if (result.kind === "refused") {
    return kept(previous, parsed.data, parsed.data.topic, "refused", {}, await personSentence());
  }

  return kept(previous, parsed.data, parsed.data.topic, "failed", {}, result.message);
}
