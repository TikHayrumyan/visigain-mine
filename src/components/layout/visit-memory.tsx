"use client";

import { useEffect } from "react";

const STORAGE_KEY = "vg-visit";

export type StoredVisit = {
  landing: string;
  seen: string;
  ref: string;
  source: string;
  medium: string;
  campaign: string;
  term: string;
  content: string;
};

/** The first page of this tab, including its utm tags. Later pages do not replace it. */
export function VisitMemory() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem(STORAGE_KEY)) return;

      const params = new URLSearchParams(window.location.search);
      const visit: StoredVisit = {
        landing: window.location.pathname.slice(0, 200),
        seen: new Date().toISOString().slice(0, 40),
        ref: document.referrer.slice(0, 500),
        source: (params.get("utm_source") ?? "").slice(0, 200),
        medium: (params.get("utm_medium") ?? "").slice(0, 200),
        campaign: (params.get("utm_campaign") ?? "").slice(0, 200),
        term: (params.get("utm_term") ?? "").slice(0, 200),
        content: (params.get("utm_content") ?? "").slice(0, 200),
      };

      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(visit));
    } catch {
      // A private tab can refuse storage. The grade still sends without the visit.
    }
  }, []);

  return null;
}

export function storedVisit(): StoredVisit | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredVisit>;
    if (!parsed || typeof parsed.landing !== "string" || !parsed.landing.startsWith("/")) return null;
    return {
      landing: parsed.landing.slice(0, 200),
      seen: typeof parsed.seen === "string" ? parsed.seen.slice(0, 40) : "",
      ref: typeof parsed.ref === "string" ? parsed.ref.slice(0, 500) : "",
      source: typeof parsed.source === "string" ? parsed.source.slice(0, 200) : "",
      medium: typeof parsed.medium === "string" ? parsed.medium.slice(0, 200) : "",
      campaign: typeof parsed.campaign === "string" ? parsed.campaign.slice(0, 200) : "",
      term: typeof parsed.term === "string" ? parsed.term.slice(0, 200) : "",
      content: typeof parsed.content === "string" ? parsed.content.slice(0, 200) : "",
    };
  } catch {
    return null;
  }
}
