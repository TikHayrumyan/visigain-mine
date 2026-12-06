"use client";

import Script from "next/script";
import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type RenderParameters = {
  sitekey: string;
  action?: string;
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
};

type TurnstileApi = {
  ready: (callback: () => void) => void;
  render: (container: HTMLElement, parameters: RenderParameters) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

function api(): TurnstileApi | undefined {
  return (window as Window & { turnstile?: TurnstileApi }).turnstile;
}

export type TurnstileHandle = {
  reset: () => void;
};

type TurnstileFieldProps = {
  ref?: Ref<TurnstileHandle>;
  siteKey: string;
  action?: string;
  onToken: (token: string | null) => void;
};

export function TurnstileField({ ref, siteKey, action, onToken }: TurnstileFieldProps) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  const renderRef = useRef<() => void>(() => {});

  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  useImperativeHandle(ref, () => ({
    reset() {
      const id = widgetId.current;
      if (id) api()?.reset(id);
    },
  }));

  useEffect(() => {
    const node = container.current;
    if (!node) return;

    let removed = false;
    let started = false;

    renderRef.current = () => {
      const turnstile = api();
      if (removed || started || widgetId.current || !turnstile) return;
      started = true;
      turnstile.ready(() => {
        if (removed || widgetId.current !== null) return;
        const ready = api();
        if (!ready || !container.current) return;
        widgetId.current = ready.render(container.current, {
          sitekey: siteKey,
          ...(action ? { action } : {}),
          callback(token) {
            onTokenRef.current(token);
          },
          "expired-callback"() {
            onTokenRef.current(null);
          },
          "error-callback"() {
            onTokenRef.current(null);
          },
        });
      });
    };

    renderRef.current();

    return () => {
      removed = true;
      renderRef.current = () => {};
      const id = widgetId.current;
      widgetId.current = null;
      if (id) api()?.remove(id);
    };
  }, [action, siteKey]);

  return (
    <>
      <Script src={SCRIPT_SRC} strategy="afterInteractive" onReady={() => renderRef.current()} />
      <div ref={container} />
    </>
  );
}
