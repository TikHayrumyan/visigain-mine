"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { storedVisit } from "@/components/layout/visit-memory";
import { useFormStatus } from "react-dom";
import { TurnstileField, useTurnstileGate, type TurnstileHandle } from "@/components/security/turnstile";
import { PRIMARY_BUTTON } from "@/components/ui/button-styles";
import { LEGAL_LINKS } from "@/config/navigation";
import { usePlaceSearch } from "@/components/home/hero/use-place-search";
import type { GradeDraft, SelectedPlace } from "@/lib/api/grade-draft";
import {
  addressSelectionSchema,
  categoryPrefill,
  gradeCopy,
  placeSelectionSchema,
  selectedWebsite,
  type PlaceSelection,
  type PlaceSuggestion,
} from "@/lib/api/places";
import {
  gradeIssues,
  gradeValues,
  initialGradeState,
  visibleError,
  type FieldOverrides,
  type GradeField,
  type GradeState,
} from "./schema";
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

/** The free-grade form. A picked business is filled in. Otherwise the owner enters the address. */
export function ScanForm({ draft }: { draft: GradeDraft }) {
  const [state, action] = useActionState(requestGrade, initialGradeState);
  const [overrides, setOverrides] = useState<{ answer: GradeState; fields: FieldOverrides } | null>(null);
  const [place, setPlace] = useState<SelectedPlace | null>(draft.place);
  const [categoryValue, setCategoryValue] = useState(draft.category);
  const [categoryHints, setCategoryHints] = useState<readonly string[]>(draft.suggestions);
  const [name, setName] = useState(draft.place?.name || draft.name);
  const [address, setAddress] = useState(draft.place?.address ?? "");
  const [website, setWebsite] = useState(draft.place?.website || draft.website);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [city, setCity] = useState("");
  const [region, setRegion] = useState(draft.defaultState);
  const [locationOpen, setLocationOpen] = useState(false);
  const [addressPending, setAddressPending] = useState(false);
  const showLocation = !place && (!draft.addressSearch || state.needsLocation || locationOpen);
  const widget = useRef<TurnstileHandle>(null);
  const gate = useTurnstileGate(state, state.status !== "idle", widget);
  const captcha = draft.bot !== null;
  const blocked = (captcha && gate.token === null) || addressPending;
  const shown = (field: GradeField): string | undefined => visibleError(field, overrides, state);

  function clearError(...fields: GradeField[]): void {
    setOverrides((current) => {
      const prev = current?.answer === state ? current.fields : {};
      const next: FieldOverrides = { ...prev };
      for (const field of fields) next[field] = null;
      return { answer: state, fields: next };
    });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>): void {
    if (blocked) {
      event.preventDefault();
      return;
    }

    const form = event.currentTarget;
    const visit = storedVisit();
    const write = (field: string, value: string) => {
      const input = form.elements.namedItem(field);
      if (input instanceof HTMLInputElement) input.value = value;
    };
    write("landing", visit?.landing ?? "");
    write("seen", visit?.seen ?? "");
    write("ref", visit?.ref ?? "");
    write("utmSource", visit?.source ?? "");
    write("utmMedium", visit?.medium ?? "");
    write("utmCampaign", visit?.campaign ?? "");
    write("utmTerm", visit?.term ?? "");
    write("utmContent", visit?.content ?? "");
    const values = gradeValues(new FormData(form));
    const errors = gradeIssues(values, draft.categories, draft.states, showLocation);

    if (Object.keys(errors).length > 0) {
      event.preventDefault();
      setOverrides((current) => {
        const prev = current?.answer === state ? current.fields : {};
        return { answer: state, fields: { ...prev, ...errors } };
      });
      const first = ORDER.find((field) => errors[field]);
      const node = first ? form.elements.namedItem(first) : null;
      if (node instanceof HTMLElement) node.focus();
      return;
    }

    const hidden: FieldOverrides = {};
    for (const field of Object.keys(state.errors) as GradeField[]) hidden[field] = null;
    setOverrides({ answer: state, fields: hidden });
    gate.consume();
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
      <input type="hidden" name="mode" value={place ? "place" : "fallback"} />
      <input type="hidden" name="placeId" value={place?.placeId ?? ""} />
      <input type="hidden" name="selection" value={place?.selection ?? ""} />
      <input type="hidden" name="started" value={state.stamp ?? draft.stamp} />
      <input
        type="text"
        name="message"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        defaultValue=""
        className="sr-only"
      />
      <input type="hidden" name="landing" defaultValue="" />
      <input type="hidden" name="seen" defaultValue="" />
      <input type="hidden" name="ref" defaultValue="" />
      <input type="hidden" name="utmSource" defaultValue="" />
      <input type="hidden" name="utmMedium" defaultValue="" />
      <input type="hidden" name="utmCampaign" defaultValue="" />
      <input type="hidden" name="utmTerm" defaultValue="" />
      <input type="hidden" name="utmContent" defaultValue="" />
      {!showLocation ? (
        <>
          <input type="hidden" name="city" value={city} />
          <input type="hidden" name="state" value={region} />
        </>
      ) : null}

      {draft.search.available ? (
        <NameField
          label={draft.copy.fieldName}
          error={shown("name")}
          value={name}
          settings={draft.search}
          onType={(value) => {
            setName(value);
            if (place && value !== place.name) setPlace(null);
            clearError("name");
          }}
          onPick={(selected) => {
            const next: SelectedPlace = {
              placeId: selected.placeId,
              selection: selected.selection,
              name: selected.name,
              address: selected.address,
              website: selectedWebsite(selected),
              websiteOptional: !selected.website,
            };
            const choice = categoryPrefill(selected.categorySuggestions, draft.categories);
            setPlace(next);
            setName(selected.name);
            setAddress(selected.address);
            setWebsite(next.website);
            setCategoryValue(choice.exact);
            setCategoryHints(choice.suggested);
            setLocationOpen(false);
            setCity("");
            clearError("name", "address", "website", "category", "city", "state");
          }}
        />
      ) : (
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
            clearError("name");
          }}
        />
      )}

      {place ? (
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
            clearError("address");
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
            setLocationOpen(false);
            clearError("address", "city", "state");
          }}
          onEdit={() => {
            setCity("");
            setRegion(draft.defaultState);
          }}
          onUnresolved={() => {
            setCity("");
            setRegion(draft.defaultState);
            setLocationOpen(true);
          }}
          onPending={setAddressPending}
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
              clearError("city");
            }}
          />
          <StateField
            states={draft.states}
            value={region}
            error={shown("state")}
            onChange={(value) => {
              setRegion(value);
              clearError("state");
            }}
          />
        </div>
      ) : null}

      <CategoryField
        key={`${categoryValue}|${categoryHints.join("|")}`}
        categories={draft.categories}
        label={draft.copy.fieldCategory}
        hint={draft.copy.categoryTitle}
        initial={categoryValue}
        suggestions={categoryHints}
        error={shown("category")}
        onChange={() => clearError("category")}
      />

      <Field
        id="scan-website"
        name="website"
        label={draft.copy.fieldWebsite}
        placeholder="yourbusiness.com"
        error={shown("website")}
        value={website}
        autoComplete="url"
        note={place?.websiteOptional ? draft.copy.noWebsite : undefined}
        onChange={(value) => {
          setWebsite(value);
          clearError("website");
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
          clearError("email");
        }}
      />

      {draft.heardFrom ? <HeardFromSelect field={draft.heardFrom} /> : null}

      <div className="flex flex-col gap-1 py-1">
        <label className="flex cursor-pointer items-center gap-2">
          <Box
            name="consent"
            checked={consent}
            invalid={Boolean(shown("consent"))}
            describedBy={shown("consent") ? "scan-consent-error" : undefined}
            onChange={(checked) => {
              setConsent(checked);
              clearError("consent");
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
        <TurnstileField ref={widget} siteKey={draft.bot.siteKey} action={draft.bot.action} onToken={gate.onToken} />
      ) : null}
      <SubmitButton label={draft.copy.button} working={draft.copy.working} locked={blocked} />
      {shown("form") ? (
        <p role="alert" className="text-body-s text-grade-f">
          {shown("form")}
        </p>
      ) : null}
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

function NameField({
  label,
  value,
  error,
  settings,
  onType,
  onPick,
}: {
  label: string;
  value: string;
  error?: string;
  settings: GradeDraft["search"];
  onType: (value: string) => void;
  onPick: (place: PlaceSelection) => void;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const search = usePlaceSearch(value, open, settings);
  const flight = useRef<AbortController | null>(null);
  const request = useRef(0);
  const suggestions = search.suggestions;
  const listOpen = open && suggestions.length > 0;
  const activeIndex = listOpen ? Math.min(active, suggestions.length - 1) : -1;
  const activeId = activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined;

  function cancel(): void {
    request.current += 1;
    flight.current?.abort();
  }

  async function choose(suggestion: PlaceSuggestion): Promise<void> {
    const sessionToken = search.currentSession();
    flight.current?.abort();
    const controller = new AbortController();
    flight.current = controller;
    const id = ++request.current;
    onType(suggestion.name);
    setOpen(false);
    if (!sessionToken) return;

    try {
      const response = await fetch("/api/v1/places/select", {
        method: "POST",
        headers: { accept: "application/json", "content-type": "application/json" },
        body: JSON.stringify({ placeId: suggestion.placeId, sessionToken }),
        signal: controller.signal,
      });
      if (id !== request.current) return;
      search.renewSession();
      if (!response.ok) return;
      const parsed = placeSelectionSchema.safeParse(await response.json());
      if (id !== request.current || !parsed.success) return;
      onPick(parsed.data);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.nativeEvent.isComposing) return;

    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      return;
    }

    if (!listOpen) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive(Math.min(activeIndex + 1, suggestions.length - 1));
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(Math.max(activeIndex - 1, 0));
      return;
    }

    if (event.key === "Enter" && activeIndex >= 0) {
      const suggestion = suggestions[activeIndex];
      if (!suggestion) return;
      event.preventDefault();
      void choose(suggestion);
    }
  }

  return (
    <div className="relative flex flex-col gap-1.5">
      <label htmlFor="scan-name" className="text-label-m text-fg">
        {label}
      </label>
      <input
        id="scan-name"
        name="name"
        value={value}
        role="combobox"
        aria-expanded={listOpen}
        aria-controls={listId}
        aria-activedescendant={activeId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "scan-name-error" : undefined}
        aria-autocomplete="list"
        placeholder="Sunrise Dental"
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        onChange={(event) => {
          cancel();
          onType(event.target.value);
          setOpen(true);
          setActive(0);
        }}
        className={inputClass(Boolean(error))}
      />
      {listOpen ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute top-full z-20 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-line bg-surface py-1 shadow-(--shadow-planCard)"
        >
          {suggestions.map((item, index) => (
            <li key={item.placeId}>
              <button
                id={`${listId}-${index}`}
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => void choose(item)}
                className="flex w-full cursor-pointer flex-col px-4 py-2 text-left hover:bg-surface-subtle"
              >
                <span className="text-body-m text-fg">{item.name}</span>
                <span className="text-label-s text-muted">{item.address}</span>
              </button>
            </li>
          ))}
          {settings.mapsAttribution ? (
            <li className="px-4 pt-2 pb-1 text-label-s text-muted">{settings.mapsAttribution}</li>
          ) : null}
        </ul>
      ) : null}
      {error ? (
        <p id="scan-name-error" className="text-body-s text-grade-f">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function AddressField({
  label,
  settings,
  enabled,
  error,
  onResolved,
  onEdit,
  onUnresolved,
  onPending,
}: {
  label: string;
  settings: GradeDraft["search"];
  enabled: boolean;
  error?: string;
  onResolved: (next: { city: string; state: string }) => void;
  onEdit: () => void;
  onUnresolved: () => void;
  onPending: (pending: boolean) => void;
}) {
  const listId = useId();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const search = useAddressSearch(value, enabled && open, settings);
  const flight = useRef<AbortController | null>(null);
  const request = useRef(0);
  const suggestions = search.suggestions;
  const listOpen = open && suggestions.length > 0;
  const activeIndex = listOpen ? Math.min(active, suggestions.length - 1) : -1;
  const activeId = activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined;

  function cancel(): void {
    request.current += 1;
    flight.current?.abort();
    onPending(false);
  }

  async function choose(suggestion: PlaceSuggestion): Promise<void> {
    const sessionToken = search.currentSession();
    flight.current?.abort();
    const controller = new AbortController();
    flight.current = controller;
    const id = ++request.current;

    setValue(suggestion.address || suggestion.name);
    setOpen(false);
    if (!sessionToken) {
      onPending(false);
      onUnresolved();
      return;
    }

    onPending(true);
    try {
      const response = await fetch("/api/v1/places/address-select", {
        method: "POST",
        headers: { accept: "application/json", "content-type": "application/json" },
        body: JSON.stringify({ placeId: suggestion.placeId, sessionToken }),
        signal: controller.signal,
      });
      if (id !== request.current) return;
      search.renewSession();
      if (!response.ok) {
        onUnresolved();
        return;
      }
      const parsed = addressSelectionSchema.safeParse(await response.json());
      if (id !== request.current) return;
      if (!parsed.success || !parsed.data.city || !parsed.data.state) {
        onUnresolved();
        return;
      }
      setValue(parsed.data.formattedAddress);
      onResolved({ city: parsed.data.city, state: parsed.data.state });
    } catch (caught) {
      if (id !== request.current) return;
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      onUnresolved();
    } finally {
      if (id === request.current) onPending(false);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.nativeEvent.isComposing) return;

    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      return;
    }

    if (!listOpen) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive(Math.min(activeIndex + 1, suggestions.length - 1));
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(Math.max(activeIndex - 1, 0));
      return;
    }

    if (event.key === "Enter" && activeIndex >= 0) {
      const suggestion = suggestions[activeIndex];
      if (!suggestion) return;
      event.preventDefault();
      void choose(suggestion);
    }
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
        aria-expanded={listOpen}
        aria-controls={listId}
        aria-activedescendant={activeId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "scan-address-error" : undefined}
        aria-autocomplete="list"
        placeholder="200 Example Blvd, Pasadena"
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        onChange={(event) => {
          cancel();
          setValue(event.target.value);
          setOpen(true);
          setActive(0);
          onEdit();
        }}
        className={inputClass(Boolean(error))}
      />
      {listOpen ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute top-full z-20 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-line bg-surface py-1 shadow-(--shadow-planCard)"
        >
          {suggestions.map((item, index) => (
            <li key={item.placeId}>
              <button
                id={`${listId}-${index}`}
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => void choose(item)}
                className="flex w-full cursor-pointer flex-col px-4 py-2 text-left hover:bg-surface-subtle"
              >
                <span className="text-body-m text-fg">{item.name}</span>
                <span className="text-label-s text-muted">{item.address}</span>
              </button>
            </li>
          ))}
          {settings.mapsAttribution ? (
            <li className="px-4 pt-2 pb-1 text-label-s text-muted">{settings.mapsAttribution}</li>
          ) : null}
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
  initial,
  suggestions,
  error,
  onChange,
}: {
  categories: readonly string[];
  label: string;
  hint: string;
  initial: string;
  suggestions: readonly string[];
  error?: string;
  onChange: () => void;
}) {
  const listId = useId();
  const [value, setValue] = useState(initial);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const exact = categories.includes(value);
  const query = value.trim().toLowerCase();
  const offered = !query && suggestions.length > 0 ? suggestions : null;
  const matches = query
    ? categories.filter((category) => category.toLowerCase().includes(query)).slice(0, 8)
    : (offered ?? categories.slice(0, 8));
  const listOpen = open && !exact && !offered && matches.length > 0;
  const activeIndex = listOpen ? Math.min(active, matches.length - 1) : -1;
  const activeId = activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined;

  function pick(category: string): void {
    setValue(category);
    setOpen(false);
    onChange();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.nativeEvent.isComposing) return;

    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      return;
    }

    if (!listOpen) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive(Math.min(activeIndex + 1, matches.length - 1));
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(Math.max(activeIndex - 1, 0));
      return;
    }

    if (event.key === "Enter" && activeIndex >= 0) {
      const category = matches[activeIndex];
      if (!category) return;
      event.preventDefault();
      pick(category);
    }
  }

  return (
    <div className="relative flex flex-col gap-1.5">
      <label htmlFor="scan-category" className="text-label-m text-fg">
        {label}
      </label>
      {offered ? (
        <div className="flex flex-col gap-2">
          <p className="text-body-s text-muted">{hint}</p>
          <div className="flex flex-wrap gap-2">
            {offered.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => pick(category)}
                className="inline-flex h-6.5 cursor-pointer items-center rounded-full border border-line px-2.5 text-label-s text-fg"
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <input
        id="scan-category"
        name="category"
        value={value}
        role="combobox"
        aria-expanded={listOpen}
        aria-controls={listId}
        aria-activedescendant={activeId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "scan-category-error" : undefined}
        aria-autocomplete="list"
        placeholder="Start typing, e.g. Med spa"
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        onChange={(event) => {
          setValue(event.target.value);
          setOpen(true);
          setActive(0);
          onChange();
        }}
        className={inputClass(Boolean(error))}
      />
      {listOpen ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute top-full z-20 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-line bg-surface py-1 shadow-(--shadow-planCard)"
        >
          {!query ? <li className="px-4 pt-2 pb-1 text-label-s text-muted">{hint}</li> : null}
          {matches.map((category, index) => (
            <li key={category}>
              <button
                id={`${listId}-${index}`}
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => pick(category)}
                className="flex w-full cursor-pointer px-4 py-2 text-left text-body-m text-fg hover:bg-surface-subtle"
              >
                {category}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {error ? (
        <p id="scan-category-error" className="text-body-s text-grade-f">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function HeardFromSelect({ field }: { field: NonNullable<GradeDraft["heardFrom"]> }) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [active, setActive] = useState(0);
  const chosen = field.options.find((option) => option.value === value);
  const border = open
    ? "border-green"
    : chosen
      ? "border-line-darken focus:border-green"
      : "[border-color:var(--color-line)] hover:border-line-darken focus:border-green";

  function pick(next: string): void {
    setValue(next);
    setOpen(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>): void {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const last = field.options.length - 1;
      if (!open) {
        const current = field.options.findIndex((option) => option.value === value);
        setActive(Math.max(0, current));
        setOpen(true);
        return;
      }
      setActive((index) => (event.key === "ArrowDown" ? Math.min(index + 1, last) : Math.max(index - 1, 0)));
      return;
    }

    if (event.key === "Enter" && open) {
      event.preventDefault();
      const option = field.options[active];
      if (option) pick(option.value);
    }
  }

  return (
    <div className="relative flex flex-col gap-1.5">
      <label htmlFor="scan-heard-from" className="text-label-m text-fg">
        {field.label}
      </label>
      <input type="hidden" name="heardFrom" value={value} />
      <button
        id="scan-heard-from"
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onClick={() => {
          if (open) {
            setOpen(false);
            return;
          }
          const current = field.options.findIndex((option) => option.value === value);
          setActive(Math.max(0, current));
          setOpen(true);
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        className={`flex h-12 w-full items-center rounded-xl border bg-surface pr-1.5 pl-4 text-left outline-none focus-visible:outline-none! ${border}`}
      >
        <span className={`min-w-0 flex-1 truncate text-base lg:text-body-m ${chosen ? "text-fg" : "text-faint"}`}>
          {chosen?.label ?? ""}
        </span>
        <span className="flex size-9 shrink-0 items-center justify-center">
          <Image
            src="/icons/chevron-down.svg"
            alt=""
            width={18}
            height={18}
            className={open ? "rotate-180" : undefined}
          />
        </span>
      </button>
      {open ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute top-full z-20 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-line bg-surface py-1 shadow-(--shadow-planCard)"
        >
          {field.options.map((option, index) => (
            <li key={option.value}>
              <button
                id={`${listId}-${index}`}
                type="button"
                role="option"
                aria-selected={option.value === value}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActive(index)}
                onClick={() => pick(option.value)}
                className={`flex w-full cursor-pointer px-4 py-2 text-left text-body-m text-fg hover:bg-surface-subtle ${
                  index === active ? "bg-surface-subtle" : ""
                }`}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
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
        aria-describedby={error ? "scan-state-error" : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass(Boolean(error))}
      >
        {states.map((state) => (
          <option key={state} value={state}>
            {state}
          </option>
        ))}
      </select>
      {error ? (
        <p id="scan-state-error" className="text-body-s text-grade-f">
          {error}
        </p>
      ) : null}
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
