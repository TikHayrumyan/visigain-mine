"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { backendFetch } from "@/lib/api/backend-fetch";
import { freshStamp } from "@/lib/api/grade-form";
import { wordingSentence } from "@/lib/api/wording";
import { GRADE_ERROR, gradeValues, parseGrade, type GradeField, type GradeState, type GradeValues } from "./schema";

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

const HEARD_VALUE = /^[a-z0-9_]{1,40}$/;

function heardValue(value: string): string {
  const text = value.trim();
  return HEARD_VALUE.test(text) ? text : "";
}

function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}

/** First-touch fields from the hidden inputs. Empty ones stay off the body. */
function visitFields(formData: FormData): Record<string, unknown> {
  const landing = clip(String(formData.get("landing") ?? ""), 200);
  const seen = clip(String(formData.get("seen") ?? ""), 40);
  const ref = clip(String(formData.get("ref") ?? ""), 500);
  const utm = {
    source: clip(String(formData.get("utmSource") ?? ""), 200),
    medium: clip(String(formData.get("utmMedium") ?? ""), 200),
    campaign: clip(String(formData.get("utmCampaign") ?? ""), 200),
    term: clip(String(formData.get("utmTerm") ?? ""), 200),
    content: clip(String(formData.get("utmContent") ?? ""), 200),
  };
  const filled = Object.fromEntries(Object.entries(utm).filter((entry) => entry[1]));

  return {
    ...(landing.startsWith("/") ? { landing } : {}),
    ...(seen ? { seen } : {}),
    ...(ref ? { ref } : {}),
    ...(Object.keys(filled).length > 0 ? { utm: filled } : {}),
  };
}

function gradeBody(values: GradeValues, formData: FormData): Record<string, unknown> {
  const heardFrom = heardValue(values.heardFrom);
  const shared = {
    category: values.category,
    email: values.email,
    consent: true,
    marketing: values.marketing,
    started: values.started,
    botToken: values.botToken,
    message: "",
    locale: "en",
    ...visitFields(formData),
    ...(heardFrom ? { heardFrom } : {}),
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
  const values = gradeValues(formData);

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
    const response = await backendFetch("/api/v1/places/scan", {
      method: "POST",
      body: gradeBody(parsed, formData),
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
        status: "invalid",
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
