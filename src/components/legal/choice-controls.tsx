"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { OUTLINE_LINK, PRIMARY_BUTTON } from "@/components/ui/button-styles";
import { choiceView, type StoredChoice } from "@/lib/legal/choices";
import { NOTICE_CHOICE_EVENT, publishAnalyticsChoice } from "@/lib/consent";

function sharingStatus(
  sharing: ReturnType<typeof choiceView>["sharing"],
  copy: { gpcOptedOut: string; sharingOn: string; optedOut: string },
): string | null {
  if (sharing === "gpc") return copy.gpcOptedOut;
  if (sharing === "on") return copy.sharingOn;
  if (sharing === "off") return copy.optedOut;

  return null;
}

/** The agree / opt-out controls. The sentences around them are rendered by the server. */
export function ChoiceControls({
  version,
  gpc,
  initial,
  agree,
  optOut,
  failure,
  shareLabel,
  partners,
  gpcLabel,
  gpcDetected,
  gpcClear,
  gpcOptedOut,
  sharingOn,
  optedOut,
  analyticsLabel,
  analyticsOn,
  analyticsOff,
  saved,
}: {
  version: string;
  gpc: boolean;
  initial: StoredChoice;
  agree: string;
  optOut: string;
  failure: string;
  shareLabel: string;
  partners: string;
  gpcLabel: string;
  gpcDetected: string;
  gpcClear: string;
  gpcOptedOut: string;
  sharingOn: string;
  optedOut: string;
  analyticsLabel: string;
  analyticsOn: string;
  analyticsOff: string;
  saved: string;
}) {
  const router = useRouter();
  const [choice, setChoice] = useState(initial);
  const [pending, setPending] = useState<"agree" | "opt_out" | null>(null);
  const [failed, setFailed] = useState(false);
  const view = choiceView(choice, gpc);
  const status = sharingStatus(view.sharing, { gpcOptedOut, sharingOn, optedOut });

  async function choose(event: "agree" | "opt_out") {
    if (pending) return;

    setPending(event);
    setFailed(false);

    try {
      const response = await fetch("/api/v1/consent", {
        method: "POST",
        headers: { accept: "application/json", "content-type": "application/json" },
        body: JSON.stringify({ event, version }),
      });

      if (!response.ok) {
        setFailed(true);
        setPending(null);
        return;
      }

      setChoice(event);
      setPending(null);
      publishAnalyticsChoice(event === "agree" && !gpc);
      window.dispatchEvent(new Event(NOTICE_CHOICE_EVENT));
      router.refresh();
    } catch {
      setFailed(true);
      setPending(null);
    }
  }

  return (
    <div data-privacy-control="" className="flex max-w-200 flex-col gap-4">
      <article className="flex flex-col gap-2 rounded-panel-sm border border-line bg-surface p-6 lg:p-8">
        <h2 className="font-display text-title-l text-fg">{gpcLabel}</h2>
        <p className="text-body-l text-muted">{gpc ? gpcDetected : gpcClear}</p>
      </article>
      <article className="flex flex-col items-start gap-4 rounded-panel-sm border border-line bg-surface p-6 lg:p-8">
        <div className="flex flex-col gap-2">
          <h2 className="font-display text-title-l text-fg">{shareLabel}</h2>
          <p className="text-body-l text-muted">{partners}</p>
          {status ? <p className="text-body-l text-fg">{status}</p> : null}
          {view.saved ? <p className="text-body-m text-muted">{saved}</p> : null}
        </div>
        {view.canAgree || view.canOptOut ? (
          <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
            {view.canOptOut ? (
              <button
                type="button"
                className={`${OUTLINE_LINK} w-full sm:w-auto`}
                disabled={pending !== null}
                onClick={() => void choose("opt_out")}
              >
                {optOut}
              </button>
            ) : null}
            {view.canAgree ? (
              <button
                type="button"
                className={`${PRIMARY_BUTTON} h-11 w-full px-5 sm:w-auto`}
                disabled={pending !== null}
                onClick={() => void choose("agree")}
              >
                {agree}
              </button>
            ) : null}
          </div>
        ) : null}
        {failed ? (
          <p role="alert" className="text-body-m text-muted">
            {failure}
          </p>
        ) : null}
      </article>
      <article className="flex flex-col gap-2 rounded-panel-sm border border-line bg-surface p-6 lg:p-8">
        <h2 className="font-display text-title-l text-fg">{analyticsLabel}</h2>
        <p className="text-body-l text-muted">{view.analyticsOn ? analyticsOn : analyticsOff}</p>
      </article>
    </div>
  );
}
