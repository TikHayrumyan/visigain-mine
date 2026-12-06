"use client";

import Script from "next/script";
import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

const SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad";

type RenderParameters = {
  sitekey: string;
  action?: string;
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
};

type TurnstileApi = {
  render: (container: HTMLElement, parameters: RenderParameters) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

type TurnstileWindow = Window & {
  turnstile?: TurnstileApi;
  onTurnstileLoad?: () => void;
};

const pending = new Set<() => void>();

function api(): TurnstileApi | undefined {
  return (window as TurnstileWindow).turnstile;
}

if (typeof window !== "undefined") {
  (window as TurnstileWindow).onTurnstileLoad = () => {
    for (const render of pending) render();
  };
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

    function render() {
      const turnstile = api();
      if (removed || widgetId.current || !turnstile || !node) return;
      widgetId.current = turnstile.render(node, {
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
    }

    pending.add(render);
    render();

    return () => {
      removed = true;
      pending.delete(render);
      const id = widgetId.current;
      widgetId.current = null;
      if (id) api()?.remove(id);
    };
  }, [action, siteKey]);

  return (
    <>
      <Script src={SCRIPT_SRC} strategy="afterInteractive" />
      <div ref={container} />
    </>
  );
}
