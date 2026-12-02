"use client";

import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import {
  useActionState,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { FREE_SCAN } from "@/config/navigation";
import { PRIMARY_BUTTON } from "@/components/ui/button-styles";
import {
  fillTemplate,
  initialWaitlistState,
  type CategoryTypeHit,
  type GoogleCategoryHit,
  type WaitlistState,
} from "@/lib/api/categories";
import { CATEGORY_MARKET } from "./categories";
import { requestBusinessType } from "./request-type";
import { useCategorySearch } from "./use-category-search";

type Hit = { kind: "type"; type: CategoryTypeHit } | { kind: "google"; category: GoogleCategoryHit };

type Picked = { label: string; cardLabel: string };

const PANEL = "absolute top-full z-20 mt-2 w-full border border-line-darken bg-surface shadow-card";

const EMPTY_DETAIL =
  "We add new business types every month. Leave your email and we’ll let you know when yours is live, or try a broader term like “pet store”.";

/** The business-type search over the marquee: a grouped list, a found card, or a no-match note. */
export function CategorySearch({
  noMatch,
  notify,
  notifyDone,
  seeAll,
  supported,
  idleCount,
  bot,
}: {
  noMatch: string;
  notify: string;
  notifyDone: string;
  seeAll: string;
  supported: string;
  idleCount: string | null;
  bot: { siteKey: string; action: string } | null;
}) {
  const listId = useId();
  const fieldRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [value, setValue] = useState("");
  const [picked, setPicked] = useState<Picked | null>(null);
  const [active, setActive] = useState(0);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const query = value.trim();
  const confirmed = picked && value === picked.label ? picked : null;
  const { result, pending } = useCategorySearch(query, confirmed === null);
  const hits: Hit[] = [
    ...(result?.types.map((type) => ({ kind: "type" as const, type })) ?? []),
    ...(result?.googleCategories.map((category) => ({ kind: "google" as const, category })) ?? []),
  ];
  const open = focused && !dismissed && confirmed === null && !pending && result !== null;
  const showList = open && hits.length > 0;
  const showEmpty = open && result !== null && result.total === 0;
  const highlighted = showList ? Math.min(active, hits.length - 1) : 0;
  const engaged = focused || confirmed !== null || open;

  function choose(next: Picked): void {
    setPicked(next);
    setValue(next.label);
    setDismissed(true);
  }

  function chooseHit(hit: Hit): void {
    if (hit.kind === "type") {
      choose({ label: hit.type.label, cardLabel: hit.type.cardLabel });
      return;
    }

    const parent = result?.types.find((type) => type.id === hit.category.typeId);
    choose({ label: hit.category.typeLabel, cardLabel: parent?.cardLabel ?? "" });
  }

  function searchAgain(): void {
    setPicked(null);
    setValue("");
    setDismissed(false);
    fieldRef.current?.focus();
  }

  useEffect(() => {
    const list = listRef.current;
    const option = document.getElementById(`${listId}-${highlighted}`);
    if (!showList || !list || !option) return;
    const listBox = list.getBoundingClientRect();
    const optionBox = option.getBoundingClientRect();
    if (optionBox.top < listBox.top) list.scrollTop -= listBox.top - optionBox.top;
    else if (optionBox.bottom > listBox.bottom) list.scrollTop += optionBox.bottom - listBox.bottom;
  }, [showList, highlighted, listId]);

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      setDismissed(true);
      return;
    }
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !showList && confirmed === null) {
      event.preventDefault();
      setDismissed(false);
      return;
    }
    if (!showList) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((highlighted + 1) % hits.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((highlighted - 1 + hits.length) % hits.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const hit = hits[highlighted];
      if (hit) chooseHit(hit);
    }
  }

  function onBlur(event: FocusEvent<HTMLDivElement>): void {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    setFocused(false);
    setDismissed(true);
  }

  return (
    <div className="absolute top-16.5 left-1/2 z-20 w-[calc(100%-2.5rem)] -translate-x-1/2 lg:w-140" onBlur={onBlur}>
      <form
        role="search"
        onSubmit={(event) => event.preventDefault()}
        className={`flex h-15 items-center gap-3 rounded-pill border bg-surface px-5.5 shadow-search ${
          engaged ? "border-green" : "border-line-darken"
        }`}
      >
        <Image src="/icons/search.svg" alt="" width={20} height={20} />
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Your business type</span>
          <input
            ref={fieldRef}
            name="category"
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showList}
            aria-controls={showList ? listId : undefined}
            aria-activedescendant={showList ? `${listId}-${highlighted}` : undefined}
            placeholder=" "
            autoComplete="off"
            value={value}
            onChange={(event) => {
              setValue(event.currentTarget.value);
              setPicked(null);
              setDismissed(false);
              setActive(0);
            }}
            onFocus={() => {
              setFocused(true);
              setDismissed(false);
            }}
            onKeyDown={onKeyDown}
            className="peer block w-full min-w-0 border-none bg-transparent text-base text-fg caret-green outline-none placeholder:text-faint focus:border-none focus:ring-0 focus:ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:outline-none! lg:text-body-l"
          />
          <span className="pointer-events-none absolute inset-0 flex items-center truncate text-base text-faint peer-not-placeholder-shown:hidden lg:text-body-l">
            <span className="lg:hidden">Search your business type</span>
            <span className="hidden lg:inline">Search your business type, e.g. “roofing contractor”</span>
          </span>
        </label>
        {confirmed ? (
          <CheckIcon className="size-5 shrink-0 text-green" />
        ) : query ? (
          <span className="shrink-0 text-body-s text-muted max-lg:sr-only" role="status">
            {matchLabel(pending || !result ? null : result.total)}
          </span>
        ) : (
          <IdleCount count={idleCount} />
        )}
      </form>

      {showList && result && (
        <div
          onMouseDown={(event) => event.preventDefault()}
          className={`${PANEL} rounded-[20px] p-2 lg:rounded-panel-sm`}
        >
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label="Business types and Google categories"
            className="max-h-[min(24rem,calc(100dvh-8rem))] overflow-y-auto overscroll-contain"
          >
            {result.types.length > 0 && (
              <Group label="Business types">
                {result.types.map((type, index) => (
                  <Option
                    key={type.id}
                    id={`${listId}-${index}`}
                    name={type.label}
                    detail={`${type.cardLabel} · ${categoryCount(type.googleCategoryCount)}`}
                    badge={type.supported ? supported : null}
                    selected={index === highlighted}
                    onSelect={() => choose({ label: type.label, cardLabel: type.cardLabel })}
                    onHighlight={() => setActive(index)}
                  />
                ))}
              </Group>
            )}
            {result.googleCategories.length > 0 && (
              <Group label="Google categories">
                {result.googleCategories.map((category, index) => {
                  const optionIndex = result.types.length + index;
                  return (
                    <Option
                      key={category.id}
                      id={`${listId}-${optionIndex}`}
                      name={category.label}
                      detail={`Included in ${category.typeLabel}`}
                      badge={category.supported ? supported : null}
                      selected={optionIndex === highlighted}
                      onSelect={() => chooseHit({ kind: "google", category })}
                      onHighlight={() => setActive(optionIndex)}
                    />
                  );
                })}
              </Group>
            )}
          </ul>
        </div>
      )}

      {confirmed && (
        <div className={`${PANEL} flex flex-col gap-4 rounded-[20px] p-5 lg:rounded-panel-sm lg:p-6`}>
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-green text-ink">
              <CheckIcon className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-title-s text-fg">
                Yes, we grade {confirmed.label.toLowerCase()}
              </span>
              <span className="mt-0.5 block text-body-s text-muted">
                {confirmed.cardLabel ? `${confirmed.cardLabel} · ${CATEGORY_MARKET}` : CATEGORY_MARKET}
              </span>
            </span>
          </div>
          <div className="flex flex-col items-stretch gap-3 lg:flex-row lg:items-center">
            <Link href={FREE_SCAN.href} className={`${PRIMARY_BUTTON} h-12 w-full px-6 lg:w-auto`}>
              {FREE_SCAN.label}
            </Link>
            <button
              type="button"
              onClick={searchAgain}
              className="text-center text-label-m text-muted hover:text-fg lg:text-left"
            >
              Not your business? Search again
            </button>
          </div>
        </div>
      )}

      {showEmpty && (
        <div
          onMouseDown={keepFieldFocus}
          className={`${PANEL} flex flex-col gap-2 rounded-[20px] p-5 lg:rounded-panel-sm lg:p-6`}
        >
          <p className="font-display text-title-s text-fg">{fillTemplate(noMatch, { query })}</p>
          <p className="text-body-m text-muted">{EMPTY_DETAIL}</p>
          <div className="flex flex-col items-stretch gap-3 pt-2 lg:flex-row lg:items-center">
            <NotifyForm key={query} query={query} notify={notify} notifyDone={notifyDone} bot={bot} />
            <button
              type="button"
              onClick={() => {
                searchAgain();
                document.getElementById("who-its-for-groups")?.scrollIntoView({ block: "center" });
              }}
              className="hidden text-center text-label-m text-muted hover:text-fg lg:text-left"
            >
              {seeAll}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** A press inside the note must not blur the field, except a press on the email input itself. */
function keepFieldFocus(event: MouseEvent<HTMLDivElement>): void {
  const target = event.target;
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
  event.preventDefault();
}

function emailError(value: string): string {
  const email = value.trim();
  if (!email) return "Please enter your email.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Please enter a valid email address.";
  return "";
}

function IdleCount({ count }: { count: string | null }) {
  if (count) return <span className="hidden shrink-0 text-body-s text-muted lg:inline">{count}</span>;

  return <span aria-hidden className="hidden h-4 w-28 shrink-0 animate-pulse rounded-pill bg-line lg:inline-block" />;
}

function matchLabel(count: number | null): string {
  if (count === null) return "";
  if (count === 1) return "1 match";
  return `${count} matches`;
}

function categoryCount(count: number): string {
  return count === 1 ? "1 Google category" : `${count} Google categories`;
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <li role="presentation">
      <p className="px-3.5 pt-2 pb-1 text-label-s text-muted">{label}</p>
      <ul role="group" aria-label={label}>
        {children}
      </ul>
    </li>
  );
}

function Option({
  id,
  name,
  detail,
  badge,
  selected,
  onSelect,
  onHighlight,
}: {
  id: string;
  name: string;
  detail: string;
  badge: string | null;
  selected: boolean;
  onSelect: () => void;
  onHighlight: () => void;
}) {
  return (
    <li role="presentation">
      <button
        id={id}
        type="button"
        role="option"
        tabIndex={-1}
        aria-selected={selected}
        onMouseEnter={onHighlight}
        onClick={onSelect}
        className={`flex w-full items-center gap-3 rounded-card px-3.5 py-3 text-left ${selected ? "bg-line-darken" : ""}`}
      >
        <span className="min-w-0 flex-1">
          <span className="block text-label-l text-fg">{name}</span>
          <span className="mt-0.5 block text-body-s text-muted">{detail}</span>
        </span>
        {badge ? (
          <span className="flex shrink-0 items-center gap-1 rounded-pill bg-chip-ok py-1 pr-2.5 pl-2 text-label-s text-fg">
            <CheckIcon className="size-3.5 text-ok" />
            {badge}
          </span>
        ) : null}
      </button>
    </li>
  );
}

type TurnstileHandle = { execute: () => boolean; reset: () => void };

function NotifyForm({
  query,
  notify,
  notifyDone,
  bot,
}: {
  query: string;
  notify: string;
  notifyDone: string;
  bot: { siteKey: string; action: string } | null;
}) {
  const [state, action, pending] = useActionState(requestBusinessType, initialWaitlistState);
  const [asking, setAsking] = useState(false);
  const [issued, setIssued] = useState<IssuedToken | null>(null);
  const [checkFailed, setCheckFailed] = useState(false);
  const [widgetKey, setWidgetKey] = useState(0);
  const turnstileRef = useRef<TurnstileHandle>(null);
  const needsTurnstile = bot !== null;
  const turnstileToken = !checkFailed && issued?.answer === state ? issued.value : null;

  function retryCheck(): void {
    setCheckFailed(false);
    setIssued(null);
    setWidgetKey((key) => key + 1);
  }

  function retryOrSubmit(event: FormEvent<HTMLFormElement>): void {
    if (checkFailed) {
      event.preventDefault();
      retryCheck();
      return;
    }
    submitNotify(event);
  }

  useEffect(() => {
    if (state.status !== "refused" && state.status !== "invalid") return;
    turnstileRef.current?.reset();
    turnstileRef.current?.execute();
  }, [state]);

  if (state.status === "done") {
    return <p className="text-body-m text-fg">{fillTemplate(notifyDone, { email: state.email, query })}</p>;
  }

  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="inline-flex h-12 w-full items-center justify-center rounded-button border border-line-darken bg-surface px-6 text-body-l text-fg lg:w-auto"
      >
        {notify}
      </button>
    );
  }

  return (
    <form
      action={action}
      noValidate
      className="flex w-full flex-col gap-2 lg:w-auto lg:flex-row lg:flex-wrap"
      onSubmit={retryOrSubmit}
    >
      <input type="hidden" name="query" value={query} />
      {bot ? <input type="hidden" name="botToken" value={turnstileToken ?? ""} /> : null}
      {bot ? (
        <InvisibleTurnstile
          key={widgetKey}
          siteKey={bot.siteKey}
          action={bot.action}
          answer={state}
          handleRef={turnstileRef}
          onToken={(next) => {
            setCheckFailed(false);
            setIssued(next);
          }}
          onFailed={() => {
            setIssued(null);
            setCheckFailed(true);
          }}
        />
      ) : null}
      <input
        name="email"
        type="email"
        autoComplete="email"
        placeholder="Email address"
        aria-label="Email address"
        aria-invalid={state.status === "invalid" || undefined}
        autoFocus
        onChange={(event) => event.currentTarget.setCustomValidity("")}
        className="h-12 w-full rounded-pill border border-line-darken bg-surface px-4 text-base text-fg outline-none placeholder:text-faint focus:border-green lg:w-56 lg:text-body-l"
      />
      <button
        type="submit"
        disabled={pending || (needsTurnstile && !checkFailed && turnstileToken === null)}
        className="inline-flex h-12 w-full items-center justify-center rounded-button border border-line-darken bg-surface px-6 text-body-l text-fg disabled:cursor-default lg:w-auto"
      >
        {notify}
      </button>
      {checkFailed ? <p className="text-body-s text-grade-f lg:basis-full">{CHECK_FAILED}</p> : null}
      {state.status === "invalid" || state.status === "refused" ? (
        <p className="text-body-s text-grade-f lg:basis-full">{state.message}</p>
      ) : null}
    </form>
  );
}

/**
 * The check runs in the background. Nothing is drawn. A token is taken when the form opens,
 * and again after every answer, because each token works once.
 */
type IssuedToken = { value: string; answer: WaitlistState };

function InvisibleTurnstile({
  siteKey,
  action,
  answer,
  handleRef,
  onToken,
  onFailed,
}: {
  siteKey: string;
  action: string;
  answer: WaitlistState;
  handleRef: RefObject<TurnstileHandle | null>;
  onToken: (issued: IssuedToken | null) => void;
  onFailed: () => void;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const publish = useEffectEvent((value: string | null) => {
    onToken(value ? { value, answer } : null);
  });
  const fail = useEffectEvent(() => {
    onFailed();
  });

  useEffect(() => {
    const node = holder.current;
    if (!node) return;
    let removed = false;
    let id: string | null = null;

    const start = () => {
      const api = turnstileApi();
      if (removed || id || !api) return;
      id = api.render(node, {
        sitekey: widgetSiteKey(siteKey),
        action,
        size: "invisible",
        execution: "execute",
        callback: (token) => publish(token),
        "error-callback": () => fail(),
        "expired-callback": () => {
          publish(null);
          if (id) api.execute(id);
        },
      });
      handleRef.current = {
        execute: () => {
          if (!id) return false;
          api.execute(id);
          return true;
        },
        reset: () => {
          if (id) api.reset(id);
        },
      };
      api.execute(id);
    };

    start();

    return () => {
      removed = true;
      handleRef.current = null;
      if (id) turnstileApi()?.remove(id);
    };
  }, [action, handleRef, scriptReady, siteKey]);

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onLoad={() => setScriptReady(true)}
        onReady={() => setScriptReady(true)}
        onError={() => onFailed()}
      />
      <div ref={holder} className="absolute size-0 overflow-hidden" aria-hidden />
    </>
  );
}

/** Cloudflare's always-pass key. Staging accepts its token. Production does not. */
const TURNSTILE_TEST_KEY = "1x00000000000000000000AA";

/** A laptop or a Vercel preview cannot use the production site key. */
function widgetSiteKey(siteKey: string): string {
  const host = window.location.hostname;
  if (host === "localhost" || host === "127.0.0.1" || host.endsWith(".vercel.app")) return TURNSTILE_TEST_KEY;
  return siteKey;
}

type TurnstileApi = {
  render: (
    element: HTMLElement,
    options: {
      sitekey: string;
      action: string;
      size: "invisible";
      execution: "execute";
      callback: (token: string) => void;
      "error-callback": () => void;
      "expired-callback": () => void;
    },
  ) => string;
  execute: (id: string) => void;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

function turnstileApi(): TurnstileApi | undefined {
  return (window as Window & { turnstile?: TurnstileApi }).turnstile;
}

const CHECK_FAILED = "We could not confirm that you are a person. Please try once more.";

function submitNotify(event: FormEvent<HTMLFormElement>): void {
  const email = event.currentTarget.elements.namedItem("email");
  if (!(email instanceof HTMLInputElement)) return;
  email.setCustomValidity(emailError(email.value));
  if (!email.reportValidity()) {
    event.preventDefault();
    return;
  }
  const token = event.currentTarget.elements.namedItem("botToken");
  if (token instanceof HTMLInputElement && !token.value) event.preventDefault();
}

function CheckIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={className}>
      <path
        d="M13.3 4 6 11.3 2.7 8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
