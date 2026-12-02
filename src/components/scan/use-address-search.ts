"use client";

import { useEffect, useRef, useState } from "react";
import { placeSearchResponseSchema, type PlaceSearchSettings, type PlaceSuggestion } from "@/lib/api/places";

async function fetchAddresses(input: string, sessionToken: string, signal: AbortSignal): Promise<PlaceSuggestion[]> {
  const response = await fetch("/api/v1/places/address-search", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify({ input, sessionToken }),
    signal,
  });

  if (!response.ok) return [];

  const parsed = placeSearchResponseSchema.safeParse(await response.json());

  return parsed.success ? parsed.data.suggestions : [];
}

/** Debounced street addresses. One session token per focus, a new one after a pick. */
export function useAddressSearch(query: string, enabled: boolean, settings: PlaceSearchSettings) {
  const { available, minChars, maxChars, debounceMs, maxSuggestions } = settings;
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [settledQuery, setSettledQuery] = useState("");
  const session = useRef<string | null>(null);

  function currentSession(): string | null {
    return session.current;
  }

  function renewSession(): void {
    session.current = null;
  }

  useEffect(() => {
    const text = query.trim();
    const searchable = enabled && available && text.length >= minChars && text.length <= maxChars;

    if (!searchable) return;

    session.current ??= crypto.randomUUID();
    const token = session.current;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void fetchAddresses(text, token, controller.signal)
        .then((next) => {
          if (controller.signal.aborted) return;
          setSuggestions(next);
          setSettledQuery(text);
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setSuggestions([]);
          setSettledQuery(text);
        });
    }, debounceMs);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [available, debounceMs, enabled, maxChars, minChars, query]);

  const text = query.trim();
  const searchable = enabled && available && text.length >= minChars && text.length <= maxChars;
  const waiting = searchable && settledQuery !== text;

  return {
    suggestions: searchable && !waiting ? suggestions.slice(0, maxSuggestions) : [],
    pending: waiting,
    currentSession,
    renewSession,
  };
}
