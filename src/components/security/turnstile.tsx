"use client";

import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

export type TurnstileHandle = {
  execute: () => void;
  reset: () => void;
};

type TurnstileFieldProps = {
  siteKey: string;
  action?: string;
  onToken: (token: string | null) => void;
  onFailed: () => void;
};

/**
 * Cloudflare's recommended React widget. The site key comes from our API.
 * `onWidgetLoad` means render finished. `execute()` runs on the next effect,
 * because `execution: "execute"` does not start the challenge by itself.
 */
export const InvisibleTurnstile = forwardRef<TurnstileHandle, TurnstileFieldProps>(function InvisibleTurnstile(
  { siteKey, action, onToken, onFailed },
  ref,
) {
  const widget = useRef<TurnstileInstance>(null);
  const [widgetId, setWidgetId] = useState<string | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      execute() {
        widget.current?.execute();
      },
      reset() {
        widget.current?.reset();
      },
    }),
    [],
  );

  useEffect(() => {
    if (!widgetId) return;
    widget.current?.execute();
  }, [widgetId]);

  return (
    <Turnstile
      ref={widget}
      siteKey={siteKey}
      options={{
        ...(action ? { action } : {}),
        execution: "execute",
        appearance: "interaction-only",
        refreshExpired: "auto",
        responseField: false,
      }}
      onWidgetLoad={setWidgetId}
      onSuccess={(token) => onToken(token)}
      onExpire={() => onToken(null)}
      onError={() => {
        onToken(null);
        onFailed();
      }}
    />
  );
});
