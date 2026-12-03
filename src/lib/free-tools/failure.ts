import type { CheckFailure } from "./result";

type FailureCopy = {
  websiteInvalid: string;
  person: string;
  siteUnreachable: string;
  rate: string;
  unavailable: string;
  invalidForm: string;
  failed: string;
};

/** The sentence for one refused check. */
export function failureMessage(status: CheckFailure, copy: FailureCopy): string {
  if (status === "website") return copy.websiteInvalid;
  if (status === "person") return copy.person;
  if (status === "unreachable") return copy.siteUnreachable;
  if (status === "rate") return copy.rate;
  if (status === "unavailable") return copy.unavailable;
  if (status === "form") return copy.invalidForm;

  return copy.failed;
}
