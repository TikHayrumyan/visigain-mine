import { z } from "zod";
import { gradeCopy } from "@/lib/api/places";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DOMAIN = /^(?:https?:\/\/)?(?:www\.)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/.*)?$/i;

export const GRADE_ERROR = {
  name: "Enter your business name.",
  address: "Enter the full address.",
  city: gradeCopy.cityError,
  state: "Choose a state.",
  category: "Choose your type of business from the list.",
  website: gradeCopy.websiteRequired,
  email: "Enter a valid email, like you@yourbusiness.com.",
  consent: "Agree to the Terms of Service and Privacy Policy.",
  form: gradeCopy.unavailable,
} as const;

export type GradeField = keyof typeof GRADE_ERROR;

export type GradeValues = {
  mode: "place" | "fallback";
  name: string;
  address: string;
  city: string;
  state: string;
  category: string;
  website: string;
  email: string;
  consent: boolean;
  marketing: boolean;
  placeId: string;
  selection: string;
  started: string;
  botToken: string;
  message: string;
};

export type GradeState = {
  status: "idle" | "invalid" | "refused";
  errors: Partial<Record<GradeField, string>>;
  stamp: string | null;
  needsLocation: boolean;
};

export const initialGradeState: GradeState = {
  status: "idle",
  errors: {},
  stamp: null,
  needsLocation: false,
};

const postedGradeSchema = z.object({
  mode: z.enum(["place", "fallback"]),
  name: z.string().trim().min(1).max(200),
  address: z.string().trim().max(300),
  city: z.string().trim().max(80),
  state: z.string().trim().max(8),
  category: z.string().trim().min(1).max(120),
  website: z.string().trim().max(200),
  email: z.string().trim().regex(EMAIL),
  consent: z.literal(true),
  marketing: z.boolean(),
  placeId: z.string().trim().max(300),
  selection: z.string().trim().max(4_000),
  started: z.string().trim().min(1).max(200),
  botToken: z.string().max(4_000),
  message: z.string().max(200),
});

export function parseGrade(values: GradeValues): GradeValues | null {
  const parsed = postedGradeSchema.safeParse(values);
  return parsed.success ? parsed.data : null;
}

/** Client checks before the request. The server repeats them and adds its own. */
export function gradeIssues(
  values: GradeValues,
  categories: readonly string[],
  states: readonly string[],
  showLocation: boolean,
): Partial<Record<GradeField, string>> {
  const errors: Partial<Record<GradeField, string>> = {};

  if (!values.name.trim()) errors.name = GRADE_ERROR.name;
  if (!showLocation && !values.address.trim()) errors.address = GRADE_ERROR.address;
  if (showLocation && !values.city.trim()) errors.city = GRADE_ERROR.city;
  if (showLocation && !states.includes(values.state)) errors.state = GRADE_ERROR.state;
  if (!categories.includes(values.category)) errors.category = GRADE_ERROR.category;
  if (values.website.trim() && !DOMAIN.test(values.website.trim())) errors.website = GRADE_ERROR.website;
  if (!EMAIL.test(values.email.trim())) errors.email = GRADE_ERROR.email;
  if (!values.consent) errors.consent = GRADE_ERROR.consent;

  return errors;
}
