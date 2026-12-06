"use client";

import {
  Turnstile,
  type TurnstileInstance,
} from "@marsidev/react-turnstile";
import type { Ref } from "react";

export type TurnstileHandle = TurnstileInstance;

type TurnstileFieldProps = {
  ref?: Ref<TurnstileHandle>;
  siteKey: string;
  action?: string;
  onToken: (token: string | null) => void;
  onFailed: () => void;
};

export function InvisibleTurnstile({
  ref,
  siteKey,
  action,
  onToken,
  onFailed,
}: TurnstileFieldProps) {
  function handleError() {
    onToken(null);
    onFailed();
  }

  return (
    <Turnstile
      ref={ref}
      siteKey={siteKey}
      options={{
        ...(action ? { action } : {}),
        appearance: "interaction-only",
        responseField: false,
      }}
      scriptOptions={{
        onError: handleError,
      }}
      onSuccess={onToken}
      onExpire={() => onToken(null)}
      onError={handleError}
    />
  );
}