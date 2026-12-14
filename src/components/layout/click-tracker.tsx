"use client";

import { useEffect, useRef } from "react";
import { ANALYTICS_CHOICE_EVENT } from "@/lib/consent";
import { linkPath, pageType } from "@/lib/track";

type AnalyticsWindow = Window & {
  gtag?: (command: "event", name: string, params?: Record<string, string>) => void;
  dataLayer?: Record<string, string>[];
};

/** One listener for tracked controls. It sends nothing until this browser allows analytics. */
export function ClickTracker({ allowed, gpc }: { allowed: boolean; gpc: boolean }) {
  const allowedRef = useRef(allowed && !gpc);

  useEffect(() => {
    allowedRef.current = allowed && !gpc;
  }, [allowed, gpc]);

  useEffect(() => {
    const onChoice = (event: Event) => {
      const detail = (event as CustomEvent<{ allowed?: boolean }>).detail;
      allowedRef.current = !gpc && detail?.allowed === true;
    };

    const onClick = (event: MouseEvent) => {
      if (!allowedRef.current) return;

      const target = event.target;
      if (!(target instanceof Element)) return;

      const element = target.closest("[data-track-event]");
      if (!element || element.closest("[data-privacy-control]")) return;

      // The hero demo cancels its own press. A real link cancels navigation and still counts.
      if (event.defaultPrevented && !(element instanceof HTMLAnchorElement)) return;

      const name = element.getAttribute("data-track-event");
      const id = element.getAttribute("data-track-id");
      const location = element.getAttribute("data-track-location");
      if (!name || !id || !location) return;

      const href =
        element instanceof HTMLAnchorElement
          ? element.getAttribute("href")
          : element.closest("form")?.getAttribute("action");
      const item = element.getAttribute("data-track-item");
      const params: Record<string, string> = {
        cta_id: id,
        cta_location: location,
        cta_text: (element.textContent ?? "").replace(/\s+/g, " ").trim(),
        link_url: href ? linkPath(href, window.location.origin) : window.location.pathname,
        page_type: pageType(window.location.pathname),
        ...(item ? { cta_item: item } : {}),
      };

      send(name, params);
    };

    window.addEventListener(ANALYTICS_CHOICE_EVENT, onChoice);
    document.addEventListener("click", onClick);

    return () => {
      window.removeEventListener(ANALYTICS_CHOICE_EVENT, onChoice);
      document.removeEventListener("click", onClick);
    };
  }, [gpc]);

  return null;
}

function send(name: string, params: Record<string, string>): void {
  const view = window as AnalyticsWindow;

  if (typeof view.gtag === "function") {
    view.gtag("event", name, params);
    return;
  }

  view.dataLayer = view.dataLayer ?? [];
  view.dataLayer.push({ event: name, ...params });
}
