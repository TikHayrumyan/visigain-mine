"use client";

import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref, type RefObject } from "react";

export type TurnstileHandle = {
  reset: () => void;
};

type TurnstileFieldProps = {
  ref?: Ref<TurnstileHandle>;
  siteKey: string;
  action?: string;
  onToken: (token: string | null) => void;
};

/**
 * Managed widget from the API sitekey.
 * `interaction-only` is Cloudflare's appearance: the checkbox stays hidden unless a visitor must solve it.
 * Invisible mode is a widget type chosen in the Cloudflare dashboard, not a client `size`.
 */
export function TurnstileField({ ref, siteKey, action, onToken }: TurnstileFieldProps) {
  const widget = useRef<TurnstileInstance>(null);

  useImperativeHandle(ref, () => ({
    reset() {
      widget.current?.reset();
    },
  }));

  if (!siteKey) return null;

  return (
    <Turnstile
      ref={widget}
      siteKey={siteKey}
      options={{ appearance: "interaction-only", ...(action ? { action } : {}) }}
      onSuccess={onToken}
      onExpire={() => onToken(null)}
      onError={() => onToken(null)}
    />
  );
}

const IDLE_ANSWER = {};

/**
 * One token gate for every form. The button stays off until this answer has a token.
 * After a settled answer the widget resets, because a token works once.
 */
export function useTurnstileGate(
  answer: object | null,
  settled: boolean,
  widget: RefObject<TurnstileHandle | null>,
) {
  const current = answer ?? IDLE_ANSWER;
  const answerRef = useRef(current);
  const [issued, setIssued] = useState<{ value: string; answer: object } | null>(null);
  const token = issued?.answer === current ? issued.value : null;

  useEffect(() => {
    answerRef.current = current;
  }, [current]);

  useEffect(() => {
    if (!settled) return;
    widget.current?.reset();
  }, [current, settled, widget]);

  const onToken = useCallback((value: string | null) => {
    setIssued(value ? { value, answer: answerRef.current } : null);
  }, []);

  const consume = useCallback(() => {
    setIssued(null);
  }, []);

  return { token, onToken, consume };
}
