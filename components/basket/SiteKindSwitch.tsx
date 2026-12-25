"use client";

import type { KeyboardEvent, ReactElement } from "react";
import { SITE_KIND_COPY } from "@/content/home";
import { SITE_KINDS } from "@/lib/pricing";
import { setSiteKind, useSiteKind } from "./useSiteKind";

/** The B2B website / ecommerce store switch. It sets the page-wide choice, so every price on the page follows it (owner, 2026-11-27). */
export function SiteKindSwitch({ className = "" }: { readonly className?: string }): ReactElement {
  const kind = useSiteKind();
  /** A radio group is one Tab stop, and the arrow keys move the choice. */
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    const to = (index + step + SITE_KINDS.length) % SITE_KINDS.length;
    const next = SITE_KINDS[to];
    if (step === 0 || next === undefined) return;
    event.preventDefault();
    setSiteKind(next);
    event.currentTarget.parentElement?.querySelectorAll("button")[to]?.focus();
  };
  return (
    <div role="radiogroup" aria-label="Type of website" className={`inline-flex rounded-full border border-line bg-sunken p-1 ${className}`}>
      {SITE_KINDS.map((k, index) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={k === kind}
          tabIndex={k === kind ? 0 : -1}
          onClick={() => setSiteKind(k)}
          onKeyDown={(event) => onKeyDown(event, index)}
          className={`h-9 cursor-pointer rounded-full px-4 text-[14px] font-medium transition-colors max-[420px]:px-3 max-[420px]:text-[13px] ${k === kind ? "bg-surface text-ink shadow-[var(--shadow-offer)]" : "text-ink-2 hover:text-ink"}`}
        >
          {SITE_KIND_COPY[k].tab}
        </button>
      ))}
    </div>
  );
}
