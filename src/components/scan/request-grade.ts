"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { backendApiOrigin, visitorSiteOrigin } from "@/lib/api/backend";
import { freshStamp } from "@/lib/api/grade-form";
import { wordingSentence } from "@/lib/api/wording";
import { GRADE_ERROR, parseGrade, type GradeField, type GradeState, type GradeValues } from "./schema";

const SEND_LIMIT_MS = 8_000;

const errorSchema = z
  .object({
    error: z
      .object({
        code: z.string().optional(),
        message_key: z.string().optional(),
      })
      .passthrough(),
  })
  .passthrough();

const FIELD_BY_CODE: Record<string, GradeField> = {
  consent_required: "consent",
  invalid_email: "email",
  disposable_email: "email",
  invalid_category: "category",
  category_unsupported: "category",
  invalid_domain: "website",
  website_required: "website",
  invalid_city: "city",
  form_expired: "form",
  bot_refused: "form",
  rate_limited: "form",
  scan_busy: "form",
  scans_paused: "form",
  bot_unavailable: "form",
};

function readValues(formData: FormData): GradeValues {
  return {
    mode: formData.get("mode") === "place" ? "place" : "fallback",
    name: String(formData.get("name") ?? ""),
    address: String(formData.get("address") ?? ""),
    city: String(formData.get("city") ?? ""),
    state: String(formData.get("state") ?? ""),
    category: String(formData.get("category") ?? ""),
    website: String(formData.get("website") ?? ""),
    email: String(formData.get("email") ?? ""),
    consent: formData.get("consent") === "on",
    marketing: formData.get("marketing") === "on",
    placeId: String(formData.get("placeId") ?? ""),
    selection: String(formData.get("selection") ?? ""),
    started: String(formData.get("started") ?? ""),
    botToken: String(formData.get("cf-turnstile-response") ?? ""),
    message: String(formData.get("message") ?? ""),
  };
}

function gradeBody(values: GradeValues): Record<string, unknown> {
  const shared = {
    category: values.category,
    email: values.email,
    consent: true,
    marketing: values.marketing,
    started: values.started,
    botToken: values.botToken,
    message: "",
    landing: "/",
    locale: "en",
  };

  if (values.mode === "place") {
    return {
      ...shared,
      place: {
        placeId: values.placeId,
        selection: values.selection,
        name: values.name,
        address: values.address,
        website: values.website,
      },
    };
  }

  return {
    ...shared,
    fallback: {
      website: values.website,
      city: values.city,
      state: values.state,
      name: values.name,
      googleProfile: "none",
    },
  };
}

/** Starts a free grade. A filled honeypot is refused without calling the grader. */
export async function requestGrade(_previous: GradeState, formData: FormData): Promise<GradeState> {
  const values = readValues(formData);

  if (values.message.trim()) {
    return { status: "invalid", errors: { form: GRADE_ERROR.form }, stamp: null, needsLocation: false };
  }

  if (values.mode === "fallback" && (!values.city.trim() || !values.state.trim())) {
    return {
      status: "invalid",
      errors: { city: values.city.trim() ? GRADE_ERROR.state : GRADE_ERROR.city },
      stamp: null,
      needsLocation: true,
    };
  }

  const parsed = parseGrade(values);

  if (!parsed || (parsed.mode === "place" && (!parsed.placeId || !parsed.selection))) {
    return { status: "invalid", errors: { form: GRADE_ERROR.form }, stamp: null, needsLocation: false };
  }

  let viewToken = "";

  try {
    const response = await fetch(`${backendApiOrigin()}/api/v1/places/scan`, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        origin: await visitorSiteOrigin(),
      },
      body: JSON.stringify(gradeBody(parsed)),
      cache: "no-store",
      signal: AbortSignal.timeout(SEND_LIMIT_MS),
    });

    if (response.status === 201) {
      const token = z.object({ viewToken: z.string().min(1) }).safeParse(await response.json());
      if (!token.success) {
        return { status: "invalid", errors: { form: GRADE_ERROR.form }, stamp: null, needsLocation: false };
      }
      viewToken = token.data.viewToken;
    } else {
      const body = errorSchema.safeParse(await response.json().catch(() => null));
      const code = body.success ? (body.data.error.code ?? "") : "";
      const key = body.success ? (body.data.error.message_key ?? "") : "";
      const field = FIELD_BY_CODE[code] ?? "form";
      const message = key ? await wordingSentence(key, GRADE_ERROR[field]) : GRADE_ERROR[field];
      const stamp = code === "form_expired" ? await freshStamp() : null;

      return {
        status: code === "bot_refused" ? "refused" : "invalid",
        errors: { [field]: message },
        stamp,
        needsLocation: field === "city",
      };
    }
  } catch {
    return { status: "invalid", errors: { form: GRADE_ERROR.form }, stamp: null, needsLocation: false };
  }

  redirect(`/scan/waiting?token=${encodeURIComponent(viewToken)}`);
}
