"use client";

import { useEffect, useState } from "react";
import { categorySearchResponseSchema, type CategorySearchResponse } from "@/lib/api/categories";

const MIN_CHARS = 2;
const MAX_CHARS = 80;
const DEBOUNCE_MS = 200;
const LIMIT = 20;

async function fetchCategories(query: string, signal: AbortSignal): Promise<CategorySearchResponse> {
  const params = new URLSearchParams({ q: query, limit: String(LIMIT), locale: "en" });
  const response = await fetch(`/api/v1/categories/search?${params}`, {
    headers: { accept: "application/json" },
    signal,
  });

  if (!response.ok) throw new Error("category search failed");

  const parsed = categorySearchResponseSchema.safeParse(await response.json());

  if (!parsed.success) throw new Error("category search unreadable");

  return parsed.data;
}

/** Debounced type search. The list stays closed until the request for the current text has settled. */
export function useCategorySearch(query: string, enabled: boolean) {
  const [result, setResult] = useState<CategorySearchResponse | null>(null);
  const [settledQuery, setSettledQuery] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const text = query.trim();
    const searchable = enabled && text.length >= MIN_CHARS && text.length <= MAX_CHARS;

    if (!searchable) return;

    const controller = new AbortController();
    const timer = setTimeout(() => {
      void fetchCategories(text, controller.signal)
        .then((next) => {
          if (controller.signal.aborted) return;
          setResult(next);
          setFailed(false);
          setSettledQuery(text);
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setResult(null);
          setFailed(true);
          setSettledQuery(text);
        });
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, query]);

  const text = query.trim();
  const inRange = enabled && text.length >= MIN_CHARS && text.length <= MAX_CHARS;
  const pending = inRange && settledQuery !== text;
  const current = !pending && !failed && settledQuery === text ? result : null;

  return { result: current, pending };
}
