"use client";

import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { forwardRef } from "react";

export type TurnstileHandle = TurnstileInstance;

type TurnstileFieldProps = {
  siteKey: string;
  action?: string;
  onToken: (token: string | null) => void;
  onFailed: () => void;
};

export const InvisibleTurnstile = forwardRef<TurnstileHandle, TurnstileFieldProps>(function InvisibleTurnstile(
  { siteKey, action, onToken, onFailed },
  ref,
) {
  return (
    <Turnstile
      ref={ref}
      siteKey={siteKey}
      options={{
        ...(action ? { action } : {}),
        appearance: "interaction-only",
        responseField: false,
      }}
      onSuccess={(token) => onToken(token)}
      onExpire={() => onToken(null)}
      onError={() => {
        onToken(null);
        onFailed();
      }}
    />
  );
});
