"use client";

import Link from "next/link";
import { useActionState, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { InvisibleTurnstile, type TurnstileHandle } from "@/components/security/turnstile";
import { PRIMARY_BUTTON } from "@/components/ui/button-styles";
import { usePlaceSearch } from "@/components/home/hero/use-place-search";
import type { PlaceSearchSettings, PlaceSuggestion } from "@/lib/api/places";
import type { ToolCopy } from "@/lib/free-tools/copy";
import { failureMessage } from "@/lib/free-tools/failure";
import { completenessLine, gradeHref, isCheckFailure, itemLabel, type ProfileResult } from "@/lib/free-tools/result";
import { checkProfile } from "./check-profile";

type Check = Awaited<ReturnType<typeof checkProfile>>;
type Issued = { value: string; answer: Check | null };
type Picked = { placeId: string; name: string; address: string; sessionToken: string };

const FIELD =
  "h-12 w-full rounded-xl border border-line-darken bg-surface px-4 text-base text-fg caret-green outline-none placeholder:text-faint focus:border-green focus-visible:outline-none! lg:text-body-m";

function ProfileReport({
  result,
  copy,
  name,
  address,
}: {
  result: ProfileResult;
  copy: ToolCopy;
  name: string;
  address: string;
}) {
  const website = result.items.find((item) => item.id === "website")?.value ?? "";
  const href = gradeHref({
    placeId: result.placeId,
    selection: result.selection,
    name,
    website,
    address: result.items.find((item) => item.id === "address")?.value || address,
  });
  const counted =
    result.present !== null && result.checked !== null
      ? completenessLine(copy.completeness, result.present, result.checked)
      : null;

  return (
    <div className="flex max-w-200 flex-col gap-4">
      {counted ? <p className="font-display text-title-s text-fg">{counted}</p> : null}
      <ul className="flex flex-col gap-3">
        {result.items.map((item) => (
          <li key={item.id} className="rounded-panel-sm border border-line bg-surface p-6">
            <p className="font-display text-title-s text-fg">{itemLabel(item.id, copy.items)}</p>
            <p className="mt-2 text-body-l text-muted">{copy.state[item.state]}</p>
            {item.value ? <p className="mt-2 text-body-m text-fg">{item.value}</p> : null}
            {item.id === "description" && item.state === "unknown" ? (
              <p className="mt-2 text-body-m text-muted">{copy.descriptionNote}</p>
            ) : null}
          </li>
        ))}
      </ul>
      {href ? (
        <Link href={href} className={`${PRIMARY_BUTTON} h-11 w-fit px-5`}>
          {copy.grade}
        </Link>
      ) : null}
    </div>
  );
}

/** The same place search as the grade, then one listing check. */
export function ProfileForm({
  siteKey,
  action,
  search,
  showAttribution,
  copy,
}: {
  siteKey: string;
  action: string;
  search: PlaceSearchSettings;
  showAttribution: boolean;
  copy: ToolCopy;
}) {
  const [state, formAction, pending] = useActionState(checkProfile, null);
  const [issued, setIssued] = useState<Issued | null>(null);
  const [checkFailed, setCheckFailed] = useState(false);
  const [widgetKey, setWidgetKey] = useState(0);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Picked | null>(null);
  const [active, setActive] = useState(0);
  const [closed, setClosed] = useState(false);
  const turnstileRef = useRef<TurnstileHandle>(null);
  const listId = useId();
  const places = usePlaceSearch(query, picked === null, search);
  const text = query.trim();
  const longEnough = text.length >= search.minChars && text.length <= search.maxChars;
  const suggestions = longEnough ? places.suggestions : [];
  const waiting = longEnough && places.pending;
  const open = picked === null && !closed && suggestions.length > 0;
  const current = Math.min(active, Math.max(suggestions.length - 1, 0));
  const token = !checkFailed && issued?.answer === state ? issued.value : null;
  const message = state && isCheckFailure(state.status) ? state.status : null;
  const pickedName = picked?.name ?? "";
  const pickedAddress = picked?.address ?? "";

  useEffect(() => {
    if (!state) return;

    turnstileRef.current?.reset();
    turnstileRef.current?.execute();
  }, [state]);

  function retryCheck(): void {
    setCheckFailed(false);
    setIssued(null);
    setWidgetKey((key) => key + 1);
  }

  function choose(suggestion: PlaceSuggestion): void {
    const sessionToken = places.currentSession();

    if (!sessionToken) return;

    setPicked({ placeId: suggestion.placeId, name: suggestion.name, address: suggestion.address, sessionToken });
    setQuery(suggestion.name);
    setClosed(true);
  }

  function onQuery(value: string): void {
    setQuery(value);
    setClosed(false);
    setActive(0);

    if (picked && value !== picked.name) setPicked(null);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "Escape") {
      setClosed(true);
      return;
    }

    if (!open) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive(Math.min(suggestions.length - 1, current + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(Math.max(0, current - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const suggestion = suggestions[current];

      if (suggestion) choose(suggestion);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>): void {
    if (checkFailed) {
      event.preventDefault();
      retryCheck();
      return;
    }

    if (!token || !picked) event.preventDefault();
  }

  return (
    <div className="flex max-w-200 flex-col gap-8">
      <form action={formAction} noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        <input
          type="text"
          name="message"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          defaultValue=""
          className="sr-only"
        />
        <input type="hidden" name="botToken" value={token ?? ""} />
        <input type="hidden" name="placeId" value={picked?.placeId ?? ""} />
        <input type="hidden" name="sessionToken" value={picked?.sessionToken ?? ""} />
        <div className="relative flex flex-col gap-1.5">
          <label htmlFor="profile-business" className="text-label-m text-fg">
            {copy.fieldBusiness}
          </label>
          <input
            id="profile-business"
            value={query}
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={open ? `${listId}-${current}` : undefined}
            placeholder={copy.placeholder}
            autoComplete="off"
            className={FIELD}
            onChange={(event) => onQuery(event.target.value)}
            onKeyDown={onKeyDown}
            onFocus={() => setClosed(false)}
          />
          {open ? (
            <ul
              id={listId}
              role="listbox"
              className="absolute inset-x-0 top-full z-10 mt-2 overflow-hidden rounded-xl border border-line bg-surface shadow-[var(--shadow-lift)]"
            >
              {suggestions.map((suggestion, index) => (
                <li key={suggestion.placeId} role="presentation">
                  <button
                    id={`${listId}-${index}`}
                    type="button"
                    role="option"
                    aria-selected={index === current}
                    className={`flex w-full flex-col items-start px-4 py-3 text-left ${index === current ? "bg-surface-subtle" : ""}`}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => choose(suggestion)}
                  >
                    <span className="text-body-m text-fg">{suggestion.name}</span>
                    <span className="text-body-m text-muted">{suggestion.address}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {showAttribution ? <p className="text-body-m text-muted">{copy.attribution}</p> : null}
        {longEnough && !waiting && suggestions.length === 0 && !picked ? (
          <p className="text-body-m text-muted">{copy.profileNone}</p>
        ) : null}
        {message ? (
          <p role="alert" className="text-body-m text-fg">
            {failureMessage(message, copy)}
          </p>
        ) : null}
        <button
          type="submit"
          className={`${PRIMARY_BUTTON} h-12 w-fit px-5`}
          disabled={pending || !picked || (!token && !checkFailed)}
        >
          {pending ? copy.working : copy.profileButton}
        </button>
        <InvisibleTurnstile
          key={widgetKey}
          siteKey={siteKey}
          action={action}
          handleRef={turnstileRef}
          onToken={(value) => setIssued(value ? { value, answer: state } : null)}
          onFailed={() => setCheckFailed(true)}
        />
      </form>
      {state?.status === "ready" ? (
        <ProfileReport result={state.result} copy={copy} name={pickedName} address={pickedAddress} />
      ) : null}
    </div>
  );
}
