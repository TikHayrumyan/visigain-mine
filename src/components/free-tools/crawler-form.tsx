"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { InvisibleTurnstile, type TurnstileHandle } from "@/components/security/turnstile";
import { PRIMARY_BUTTON } from "@/components/ui/button-styles";
import type { ToolCopy } from "@/lib/free-tools/copy";
import { failureMessage } from "@/lib/free-tools/failure";
import { gradeHref, isCheckFailure, type CrawlerResult } from "@/lib/free-tools/result";
import { checkCrawlers } from "./check-crawlers";

type Check = Awaited<ReturnType<typeof checkCrawlers>>;
type Issued = { value: string; answer: Check | null };

const FIELD =
  "h-12 w-full rounded-xl border border-line-darken bg-surface px-4 text-base text-fg caret-green outline-none placeholder:text-faint focus:border-green focus-visible:outline-none! lg:text-body-m";

function robotsNotice(result: CrawlerResult, copy: ToolCopy): string | null {
  if (result.robots === "error") return copy.robotsError;
  if (result.robots === "missing") return copy.robotsMissing;
  if (result.robots === "unreachable") return copy.robotsUnreachable;

  return null;
}

function CrawlerReport({ result, copy }: { result: CrawlerResult; copy: ToolCopy }) {
  const href = gradeHref({ domain: result.domain });
  const robots = robotsNotice(result, copy);

  return (
    <div className="flex max-w-200 flex-col gap-4">
      {robots ? (
        <p className="rounded-panel-sm border border-line bg-surface p-6 text-body-l text-muted">{robots}</p>
      ) : null}
      {result.summary ? <p className="text-body-l text-fg">{result.summary}</p> : null}
      {result.crawlers.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {result.crawlers.map((row) => (
            <li key={row.token} className="rounded-panel-sm border border-line bg-surface p-6">
              <p className="font-display text-title-s text-fg">{row.operator || row.token}</p>
              {row.operator ? <p className="text-body-m text-muted">{row.token}</p> : null}
              <p className="mt-2 text-body-l text-fg">{copy.access[row.access]}</p>
              {row.userInitiated ? <p className="mt-2 text-body-m text-muted">{copy.userInitiated}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {result.directives.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h2 className="font-display text-title-l text-fg">{copy.directives}</h2>
          <ul className="flex list-disc flex-col gap-2 pl-5 text-body-l text-muted">
            {result.directives.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {href ? (
        <Link href={href} className={`${PRIMARY_BUTTON} h-11 w-fit px-5`}>
          {copy.grade}
        </Link>
      ) : null}
    </div>
  );
}

/** The website field. The token is taken when the widget mounts and replaced after every answer. */
export function CrawlerForm({ siteKey, action, copy }: { siteKey: string; action: string; copy: ToolCopy }) {
  const [state, formAction, pending] = useActionState(checkCrawlers, null);
  const [issued, setIssued] = useState<Issued | null>(null);
  const [checkFailed, setCheckFailed] = useState(false);
  const [website, setWebsite] = useState("");
  const turnstileRef = useRef<TurnstileHandle>(null);
  const token = !checkFailed && issued?.answer === state ? issued.value : null;
  const message = state && isCheckFailure(state.status) ? state.status : null;

  useEffect(() => {
    if (!state) return;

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

    if (!token) event.preventDefault();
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
        <div className="flex flex-col gap-1.5">
          <label htmlFor="crawler-website" className="text-label-m text-fg">
            {copy.fieldWebsite}
          </label>
          <input
            id="crawler-website"
            name="website"
            type="text"
            inputMode="url"
            autoComplete="url"
            required
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
            className={FIELD}
          />
        </div>
        {message ? (
          <p role="alert" className="text-body-m text-fg">
            {failureMessage(message, copy)}
          </p>
        ) : null}
        <button
          type="submit"
          className={`${PRIMARY_BUTTON} h-12 w-fit px-5`}
          disabled={pending || (!token && !checkFailed)}
        >
          {pending ? copy.working : copy.crawlersButton}
        </button>
        <InvisibleTurnstile
          siteKey={siteKey}
          action={action}
          handleRef={turnstileRef}
          onToken={(value) => setIssued(value ? { value, answer: state } : null)}
          onFailed={() => setCheckFailed(true)}
        />
      </form>
      {state?.status === "ready" ? <CrawlerReport result={state.result} copy={copy} /> : null}
    </div>
  );
}
