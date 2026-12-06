"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useFormStatus } from "react-dom";
import { InvisibleTurnstile, type TurnstileHandle } from "@/components/security/turnstile";
import { PRIMARY_BUTTON } from "@/components/ui/button-styles";
import { LEGAL_LINKS } from "@/config/navigation";
import type { GradeDraft } from "@/lib/api/grade-draft";
import { addressSelectionSchema, gradeCopy, type PlaceSuggestion } from "@/lib/api/places";
import { gradeIssues, initialGradeState, type GradeField, type GradeState, type GradeValues } from "./schema";
import { requestGrade } from "./request-grade";
import { useAddressSearch } from "./use-address-search";

const ORDER: readonly GradeField[] = ["name", "address", "city", "state", "category", "website", "email", "consent"];
const UNDERLINE =
  "underline decoration-current decoration-from-font underline-offset-0 [text-decoration-skip-ink:none] [text-underline-position:from-font]";
const LINK = `cursor-pointer text-fg ${UNDERLINE}`;
const MUTED_LINK = `cursor-pointer text-muted ${UNDERLINE}`;
const TERMS = LEGAL_LINKS.find((link) => link.href === "/terms");
const PRIVACY = LEGAL_LINKS.find((link) => link.href === "/privacy");

function inputClass(invalid: boolean): string {
  return `h-12 w-full rounded-xl border bg-surface px-4 text-base text-fg caret-green outline-none placeholder:text-faint focus-visible:outline-none! lg:text-body-m ${
    invalid ? "border-grade-f" : "[border-color:var(--color-line)] focus:border-green"
  }`;
}

type IssuedToken = { value: string; answer: GradeState };

/** The free-grade form. A picked business is filled in. Otherwise the owner enters the address. */
export function ScanForm({ draft }: { draft: GradeDraft }) {
  const [state, action, pending] = useActionState(requestGrade, initialGradeState);
  const [clientErrors, setClientErrors] = useState<Partial<Record<GradeField, string>>>({});
  const [issued, setIssued] = useState<IssuedToken | null>(null);
  const [checkFailed, setCheckFailed] = useState(false);
  const [name, setName] = useState(draft.place?.name || draft.name);
  const [address, setAddress] = useState(draft.place?.address ?? "");
  const [website, setWebsite] = useState(draft.place?.website || draft.website);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [city, setCity] = useState("");
  const [region, setRegion] = useState(draft.defaultState);
  const turnstileRef = useRef<TurnstileHandle>(null);
  const showLocation = !draft.place && (!draft.addressSearch || state.needsLocation);
  const token = !checkFailed && issued?.answer === state ? issued.value : null;
  const shown = (field: GradeField): string | undefined => clientErrors[field] ?? state.errors[field];

  useEffect(() => {
    if (state.status !== "refused" && state.status !== "invalid") return;
    turnstileRef.current?.reset();
    turnstileRef.current?.execute();
  }, [state]);

  function retryCheck(): void {
    setCheckFailed(false);
    setIssued(null);
    turnstileRef.current?.reset();
    turnstileRef.current?.execute();
  }

  function onSubmit(event: FormEvent<HTMLFormElement>): void {
    if (checkFailed) {
      event.preventDefault();
      retryCheck();
      return;
    }

    const form = event.currentTarget;
    const values = readValues(form);
    const errors = gradeIssues(values, draft.categories, draft.states, showLocation);

    if (draft.bot && !values.botToken) {
      event.preventDefault();
      return;
    }

    if (Object.keys(errors).length > 0) {
      event.preventDefault();
      setClientErrors(errors);
      const first = ORDER.find((field) => errors[field]);
      const node = first ? form.elements.namedItem(first) : null;
      if (node instanceof HTMLElement) node.focus();
      return;
    }

    setClientErrors({});
  }

  return (
    <form
      action={action}
      noValidate
      data-theme="light"
      onSubmit={onSubmit}
      className="flex flex-col gap-5 rounded-card-lg bg-surface p-5 shadow-(--shadow-planCard) lg:w-130 lg:p-10"
    >
      <h2 className="font-display text-title-s text-fg">{draft.copy.detailsTitle}</h2>
      {draft.notice ? <p className="text-body-s text-grade-f">{draft.notice}</p> : null}
      <input type="hidden" name="mode" value={draft.place ? "place" : "fallback"} />
      <input type="hidden" name="placeId" value={draft.place?.placeId ?? ""} />
      <input type="hidden" name="selection" value={draft.place?.selection ?? ""} />
      <input type="hidden" name="started" value={state.stamp ?? draft.stamp} />
      <input type="hidden" name="botToken" value={token ?? ""} />
      <input
        type="text"
        name="message"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        defaultValue=""
        className="sr-only"
      />
      {!showLocation ? (
        <>
          <input type="hidden" name="city" value={city} />
          <input type="hidden" name="state" value={region} />
        </>
      ) : null}

      <Field
        id="scan-name"
        name="name"
        label={draft.copy.fieldName}
        placeholder="Sunrise Dental"
        error={shown("name")}
        value={name}
        autoComplete="organization"
        onChange={(value) => {
          setName(value);
          setClientErrors((current) => ({ ...current, name: undefined }));
        }}
      />

      {draft.place ? (
        <Field
          id="scan-address"
          name="address"
          label={draft.copy.fieldAddress}
          placeholder="100 Example Blvd, Pasadena, CA 91101"
          error={shown("address")}
          value={address}
          autoComplete="street-address"
          onChange={(value) => {
            setAddress(value);
            setClientErrors((current) => ({ ...current, address: undefined }));
          }}
        />
      ) : draft.addressSearch ? (
        <AddressField
          label={draft.copy.fieldAddress}
          settings={draft.search}
          enabled={!showLocation}
          error={shown("address")}
          onResolved={(next) => {
            setCity(next.city);
            setRegion(next.state || draft.defaultState);
            setClientErrors((current) => ({ ...current, address: undefined, city: undefined }));
          }}
          onEdit={() => setCity("")}
        />
      ) : null}

      {showLocation ? (
        <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3">
          <Field
            id="scan-city"
            name="city"
            label="City"
            placeholder="Santa Monica"
            error={shown("city")}
            value={city}
            autoComplete="address-level2"
            onChange={(value) => {
              setCity(value);
              setClientErrors((current) => ({ ...current, city: undefined }));
            }}
          />
          <StateField
            states={draft.states}
            value={region}
            error={shown("state")}
            onChange={(value) => {
              setRegion(value);
              setClientErrors((current) => ({ ...current, state: undefined }));
            }}
          />
        </div>
      ) : null}

      <CategoryField
        categories={draft.categories}
        label={draft.copy.fieldCategory}
        hint={draft.copy.categoryTitle}
        error={shown("category")}
        onChange={() => setClientErrors((current) => ({ ...current, category: undefined }))}
      />

      <Field
        id="scan-website"
        name="website"
        label={draft.copy.fieldWebsite}
        placeholder="yourbusiness.com"
        error={shown("website")}
        value={website}
        autoComplete="url"
        note={draft.place?.websiteOptional ? draft.copy.noWebsite : undefined}
        onChange={(value) => {
          setWebsite(value);
          setClientErrors((current) => ({ ...current, website: undefined }));
        }}
      />
      <Field
        id="scan-email"
        name="email"
        label={draft.copy.emailLabel}
        placeholder="you@yourbusiness.com"
        type="email"
        error={shown("email")}
        value={email}
        autoComplete="email"
        onChange={(value) => {
          setEmail(value);
          setClientErrors((current) => ({ ...current, email: undefined }));
        }}
      />

      <div className="flex flex-col gap-1 py-1">
        <label className="flex cursor-pointer items-center gap-2">
          <Box
            name="consent"
            checked={consent}
            invalid={Boolean(shown("consent"))}
            describedBy={shown("consent") ? "scan-consent-error" : undefined}
            onChange={(checked) => {
              setConsent(checked);
              setClientErrors((current) => ({ ...current, consent: undefined }));
            }}
          />
          <ConsentText sentence={draft.copy.consent} />
        </label>
        {shown("consent") ? (
          <p id="scan-consent-error" className="pl-10 text-body-s text-grade-f">
            {shown("consent")}
          </p>
        ) : null}
        <label className="flex cursor-pointer items-center gap-2">
          <Box name="marketing" checked={marketing} onChange={setMarketing} />
          <span className="min-w-0 flex-1 text-body-m text-fg">{draft.copy.marketing}</span>
        </label>
      </div>

      {draft.bot ? (
        <InvisibleTurnstile
          siteKey={draft.bot.siteKey}
          action={draft.bot.action}
          handleRef={turnstileRef}
          onToken={(next) => {
            if (next) {
              setCheckFailed(false);
              setIssued({ value: next, answer: state });
              return;
            }
            setIssued(null);
          }}
          onFailed={() => {
            setIssued(null);
            setCheckFailed(true);
          }}
        />
      ) : null}

      <SubmitButton
        label={draft.copy.button}
        working={draft.copy.working}
        locked={Boolean(draft.bot) && !checkFailed && token === null}
      />
      {checkFailed ? <p className="text-body-s text-grade-f">{draft.copy.checkFailed}</p> : null}
      {shown("form") ? <p className="text-body-s text-grade-f">{shown("form")}</p> : null}
      {draft.place ? (
        <Link href="/" className="text-center text-label-m text-muted hover:text-fg">
          {draft.copy.confirmNo}
        </Link>
      ) : null}

      <div className="flex flex-col gap-1.5 border-t border-line pt-4">
        <p className="text-body-s text-muted">
          {draft.copy.collect}{" "}
          {PRIVACY ? (
            <Link href={`${PRIVACY.href}#collection`} className={MUTED_LINK}>
              Privacy Policy, section 3.2.
            </Link>
          ) : null}
        </p>
        <p className="text-body-s text-faint">{draft.copy.weekly}</p>
      </div>
    </form>
  );
}

function ConsentText({ sentence }: { sentence: string }) {
  if (sentence !== gradeCopy.consent) {
    return <span className="min-w-0 flex-1 text-body-m text-fg">{sentence}</span>;
  }

  return (
    <span className="min-w-0 flex-1 text-body-m text-fg">
      I agree to the{" "}
      {TERMS ? (
        <Link href={TERMS.href} className={LINK}>
          Terms of Service
        </Link>
      ) : (
        "Terms of Service"
      )}{" "}
      and{" "}
      {PRIVACY ? (
        <Link href={PRIVACY.href} className={LINK}>
          Privacy Policy
        </Link>
      ) : (
        "Privacy Policy"
      )}
    </span>
  );
}

function AddressField({
  label,
  settings,
  enabled,
  error,
  onResolved,
  onEdit,
}: {
  label: string;
  settings: GradeDraft["search"];
  enabled: boolean;
  error?: string;
  onResolved: (next: { city: string; state: string }) => void;
  onEdit: () => void;
}) {
  const listId = useId();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const search = useAddressSearch(value, enabled && open, settings);

  async function choose(suggestion: PlaceSuggestion): Promise<void> {
    const sessionToken = search.currentSession();
    setValue(suggestion.address || suggestion.name);
    setOpen(false);
    if (!sessionToken) return;

    const response = await fetch("/api/v1/places/address-select", {
      method: "POST",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify({ placeId: suggestion.placeId, sessionToken }),
    });
    search.renewSession();

    if (!response.ok) return;

    const parsed = addressSelectionSchema.safeParse(await response.json());
    if (!parsed.success || !parsed.data.city || !parsed.data.state) return;

    setValue(parsed.data.formattedAddress);
    onResolved({ city: parsed.data.city, state: parsed.data.state });
  }

  return (
    <div className="relative flex flex-col gap-1.5">
      <label htmlFor="scan-address" className="text-label-m text-fg">
        {label}
      </label>
      <input
        id="scan-address"
        name="address"
        value={value}
        role="combobox"
        aria-expanded={open && search.suggestions.length > 0}
        aria-controls={listId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "scan-address-error" : undefined}
        aria-autocomplete="list"
        placeholder="200 Example Blvd, Pasadena"
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(event) => {
          setValue(event.target.value);
          setOpen(true);
          onEdit();
        }}
        className={inputClass(Boolean(error))}
      />
      {open && search.suggestions.length > 0 ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute top-full z-20 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-line bg-surface py-1 shadow-(--shadow-planCard)"
        >
          {search.suggestions.map((item) => (
            <li key={item.placeId}>
              <button
                type="button"
                role="option"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => void choose(item)}
                className="flex w-full cursor-pointer flex-col px-4 py-2 text-left hover:bg-surface-subtle"
              >
                <span className="text-body-m text-fg">{item.name}</span>
                <span className="text-label-s text-muted">{item.address}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {error ? (
        <p id="scan-address-error" className="text-body-s text-grade-f">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function CategoryField({
  categories,
  label,
  hint,
  error,
  onChange,
}: {
  categories: readonly string[];
  label: string;
  hint: string;
  error?: string;
  onChange: () => void;
}) {
  const listId = useId();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const exact = categories.includes(value);
  const query = value.trim().toLowerCase();
  const matches = query
    ? categories.filter((category) => category.toLowerCase().includes(query)).slice(0, 8)
    : categories.slice(0, 8);

  return (
    <div className="relative flex flex-col gap-1.5">
      <label htmlFor="scan-category" className="text-label-m text-fg">
        {label}
      </label>
      <input
        id="scan-category"
        name="category"
        value={value}
        role="combobox"
        aria-expanded={open && !exact}
        aria-controls={listId}
        aria-invalid={error ? true : undefined}
        aria-autocomplete="list"
        placeholder="Start typing, e.g. Med spa"
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(event) => {
          setValue(event.target.value);
          setOpen(true);
          onChange();
        }}
        className={inputClass(Boolean(error))}
      />
      {open && !exact && matches.length > 0 ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute top-full z-20 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-line bg-surface py-1 shadow-(--shadow-planCard)"
        >
          {!query ? <li className="px-4 pt-2 pb-1 text-label-s text-muted">{hint}</li> : null}
          {matches.map((category) => (
            <li key={category}>
              <button
                type="button"
                role="option"
                aria-selected={category === value}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  setValue(category);
                  setOpen(false);
                  onChange();
                }}
                className="flex w-full cursor-pointer px-4 py-2 text-left text-body-m text-fg hover:bg-surface-subtle"
              >
                {category}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {error ? <p className="text-body-s text-grade-f">{error}</p> : null}
    </div>
  );
}

function StateField({
  states,
  value,
  error,
  onChange,
}: {
  states: readonly string[];
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="scan-state" className="text-label-m text-fg">
        State
      </label>
      <select
        id="scan-state"
        name="state"
        value={value}
        aria-invalid={error ? true : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass(Boolean(error))}
      >
        {states.map((state) => (
          <option key={state} value={state}>
            {state}
          </option>
        ))}
      </select>
      {error ? <p className="text-body-s text-grade-f">{error}</p> : null}
    </div>
  );
}

function SubmitButton({ label, working, locked }: { label: string; working: string; locked: boolean }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending || locked}
      className={`${PRIMARY_BUTTON} h-12 w-full cursor-pointer px-6 disabled:cursor-default`}
    >
      {pending ? working : label}
    </button>
  );
}

function Box({
  name,
  checked,
  invalid,
  describedBy,
  onChange,
}: {
  name: string;
  checked: boolean;
  invalid?: boolean;
  describedBy?: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <span className="grid size-8 shrink-0 place-items-center">
      <input
        type="checkbox"
        name={name}
        checked={checked}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
        onChange={(event) => onChange(event.target.checked)}
        className="peer col-start-1 row-start-1 size-5.5 appearance-none rounded-lg border border-line-darken bg-surface checked:border-ink checked:bg-ink"
      />
      <svg
        viewBox="0 0 12 12"
        aria-hidden
        className="pointer-events-none col-start-1 row-start-1 hidden size-3 text-surface peer-checked:block"
      >
        <path
          d="M2 6.2L4.6 8.8L10 3.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function Field({
  id,
  name,
  label,
  placeholder,
  error,
  value,
  type = "text",
  autoComplete,
  note,
  onChange,
}: {
  id: string;
  name: string;
  label: string;
  placeholder: string;
  error?: string;
  value: string;
  type?: "text" | "email";
  autoComplete: string;
  note?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-label-m text-fg">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass(Boolean(error))}
      />
      {note ? <p className="text-body-s text-muted">{note}</p> : null}
      {error ? (
        <p id={`${id}-error`} className="text-body-s text-grade-f">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function readValues(form: HTMLFormElement): GradeValues {
  return {
    mode: valueOf(form, "mode") === "place" ? "place" : "fallback",
    name: valueOf(form, "name"),
    address: valueOf(form, "address"),
    city: valueOf(form, "city"),
    state: valueOf(form, "state"),
    category: valueOf(form, "category"),
    website: valueOf(form, "website"),
    email: valueOf(form, "email"),
    consent: checked(form, "consent"),
    marketing: checked(form, "marketing"),
    placeId: valueOf(form, "placeId"),
    selection: valueOf(form, "selection"),
    started: valueOf(form, "started"),
    botToken: valueOf(form, "botToken"),
    message: valueOf(form, "message"),
  };
}

function valueOf(form: HTMLFormElement, name: string): string {
  const field = form.elements.namedItem(name);
  if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) return field.value;
  return "";
}

function checked(form: HTMLFormElement, name: string): boolean {
  const field = form.elements.namedItem(name);
  return field instanceof HTMLInputElement && field.checked;
}
