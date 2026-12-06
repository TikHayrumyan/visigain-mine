"use client";

import Script from "next/script";
import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";

export type TurnstileHandle = { execute: () => boolean; reset: () => void };

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/** Cloudflare's always-pass key. Staging accepts its token. Production does not. */
const TEST_KEY = "1x00000000000000000000AA";

type TurnstileApi = {
  render: (
    element: HTMLElement,
    options: {
      sitekey: string;
      action?: string;
      appearance: "interaction-only";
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

/** The backend added this preview to the production Turnstile widget. */
const ALLOWED_PREVIEW = "visigain-mine.vercel.app";

/** A laptop or an unlisted Vercel preview cannot use the production site key. */
function widgetSiteKey(siteKey: string): string {
  const host = window.location.hostname;
  const unlistedPreview = host.endsWith(".vercel.app") && host !== ALLOWED_PREVIEW;

  if (host === "localhost" || host === "127.0.0.1" || unlistedPreview) return TEST_KEY;
  return siteKey;
}

/**
 * Hidden check. The widget is created once for this container.
 * Recreating it when the script became ready removed the live widget before its token arrived.
 */
export function InvisibleTurnstile({
  siteKey,
  action,
  handleRef,
  onToken,
  onFailed,
}: {
  siteKey: string;
  action?: string;
  handleRef: RefObject<TurnstileHandle | null>;
  onToken: (token: string | null) => void;
  onFailed: () => void;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const [scriptReady, setScriptReady] = useState(false);

  const start = useEffectEvent(() => {
    if (widgetId.current) return;

    const api = turnstileApi();
    const node = holder.current;
    if (!api || !node) return;

    let id: string;
    try {
      id = api.render(node, {
        sitekey: widgetSiteKey(siteKey),
        ...(action ? { action } : {}),
        appearance: "interaction-only",
        execution: "execute",
        callback: (token) => onToken(token),
        "error-callback": () => onFailed(),
        "expired-callback": () => {
          onToken(null);
          const current = widgetId.current;
          if (current) api.execute(current);
        },
      });
    } catch {
      onFailed();
      return;
    }

    widgetId.current = id;
    handleRef.current = {
      execute: () => {
        const current = widgetId.current;
        if (!current) return false;
        api.execute(current);
        return true;
      },
      reset: () => {
        const current = widgetId.current;
        if (current) api.reset(current);
      },
    };

    // A strict-mode replay removes this widget before the task runs, so the first one is not executed.
    queueMicrotask(() => {
      if (widgetId.current !== id) return;
      api.execute(id);
    });
  });

  useEffect(() => {
    if (!scriptReady) return;

    start();

    return () => {
      const id = widgetId.current;
      widgetId.current = null;
      handleRef.current = null;
      if (id) turnstileApi()?.remove(id);
    };
  }, [handleRef, scriptReady]);

  return (
    <>
      <Script
        src={SCRIPT}
        strategy="afterInteractive"
        onLoad={() => setScriptReady(true)}
        onReady={() => setScriptReady(true)}
        onError={() => onFailed()}
      />
      <div ref={holder} className="absolute size-0 overflow-hidden" aria-hidden />
    </>
  );
}
