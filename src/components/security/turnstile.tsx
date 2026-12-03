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
 * Hidden check. Cloudflare no longer accepts size "invisible": the widget stays
 * hidden unless it has to ask for a click. The token is taken when the widget
 * mounts, and the parent asks again after every answer, because each token works once.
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
  const [scriptReady, setScriptReady] = useState(false);
  const publish = useEffectEvent((token: string | null) => {
    onToken(token);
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
      try {
        id = api.render(node, {
          sitekey: widgetSiteKey(siteKey),
          ...(action ? { action } : {}),
          appearance: "interaction-only",
          execution: "execute",
          callback: (token) => publish(token),
          "error-callback": () => fail(),
          "expired-callback": () => {
            publish(null);
            if (id) api.execute(id);
          },
        });
      } catch {
        fail();
        return;
      }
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
