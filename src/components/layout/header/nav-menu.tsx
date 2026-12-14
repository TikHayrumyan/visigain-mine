"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

const CLOSE_DELAY_MS = 150;

/** A header menu. It opens on hover and from the keyboard, and closes on Escape or a choice. */
export function NavMenu({
  label,
  align = "start",
  children,
}: {
  label: string;
  align?: "start" | "end";
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<number | null>(null);
  const panelId = useId();

  function openMenu(): void {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    setOpen(true);
  }

  function scheduleClose(): void {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
  }

  useEffect(() => {
    return () => {
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="relative flex h-full items-center" onMouseEnter={openMenu} onMouseLeave={scheduleClose}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls={panelId}
        className="inline-flex items-center gap-1 text-label-m text-fg"
        onClick={openMenu}
      >
        {label}
        <Image
          src="/icons/chevron-down.svg"
          alt="icon for chevron down"
          width={18}
          height={18}
          className={open ? "rotate-180" : undefined}
        />
      </button>
      {open ? (
        <div className={`absolute top-full z-40 pt-1 ${align === "end" ? "right-0" : "left-0"}`}>
          <div
            id={panelId}
            className="rounded-xl border border-line bg-surface p-2 shadow-(--shadow-planCard)"
            onClick={() => setOpen(false)}
          >
            {children}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** A phone-menu row that opens its links, set in from the left so they read as nested. */
export function MobileNavGroup({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        className="flex h-16 w-full items-center justify-between text-headline-s text-fg"
        onClick={() => setOpen((current) => !current)}
      >
        {title}
        <Image
          src="/icons/chevron-down.svg"
          alt=""
          width={20}
          height={20}
          className={open ? "rotate-180" : undefined}
        />
      </button>
      {open ? (
        <div id={panelId} className="pb-2 pl-6">
          {children}
        </div>
      ) : null}
    </li>
  );
}

export function MenuLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="block rounded-lg px-3 py-2 text-body-m text-fg no-underline hover:bg-surface-subtle">
      {label}
    </Link>
  );
}
