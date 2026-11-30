"use client";
import type { ReactElement } from "react";
import { useCurrency } from "@/components/currency/CurrencyProvider";
import { monitoringSlotLabel } from "@/content/basket-card";
import { monitoringCopy } from "@/content/pricing";
import { monitoring } from "@/lib/basket-store";
import { Switch } from "../ui/Switch";
import { useMonitoring } from "./useMonitoring";

/**
 * Dedicated Expert Monitoring as its own basket row, laid out like a plan row in the pricing hero: tap the row or the
 * switch to add or remove it. It shares the page-wide basket with the plan rows, the dock and the monitoring band.
 */
export function MonitoringRow({ className = "" }: { readonly className?: string }): ReactElement {
  const added = useMonitoring();
  const copy = monitoringCopy(useCurrency());
  return (
    <div
      onClick={() => monitoring.set(!monitoring.get())}
      className={`grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-3.5 border-t border-line py-3.5 last:border-b ${className}`}
    >
      <i aria-hidden="true" className="size-3 rounded-[4px] bg-ink" />
      <span>
        <b className="block font-display text-[19px] font-medium tracking-[-0.02em]">{copy.title}</b>
        <span className="text-[13.5px] text-ink-2">{copy.body}</span>
      </span>
      <span className="num whitespace-nowrap font-display text-lg">{copy.price}</span>
      <Switch checked={added} label={monitoringSlotLabel(added)} onChange={() => monitoring.set(!monitoring.get())} />
    </div>
  );
}
