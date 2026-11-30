"use client";
// components/analytics/ConversionTracking.tsx
import { track } from "@vercel/analytics";
import { useEffect } from "react";
import { pushConversion } from "@/components/consent/tags";
import { clickEvent } from "@/lib/analytics";
import { campaignClickBody } from "@/lib/campaign-click";

/**
 * One document listener reports clicks on links and buttons marked with trackAttrs(), so server-rendered buttons stay server
 * components. Capture phase, so it runs before a client-side navigation replaces the page.
 */
export function ConversionTracking(): null {
  useEffect(() => {
    const onClick = (event: MouseEvent): void => {
      const marked = event.target instanceof Element ? event.target.closest<HTMLElement>("a[data-track], button[data-track]") : null;
      const conversion = marked ? clickEvent(marked.dataset, marked instanceof HTMLAnchorElement ? marked.href : "") : null;
      if (!conversion) return;
      track(conversion.name, conversion.properties);
      pushConversion(conversion);
      // Only a page that carries a campaign code (CampaignChoice's wrapper) counts the click for it.
      const counted = campaignClickBody(marked?.closest<HTMLElement>("[data-campaign-code]")?.dataset.campaignCode, conversion);
      if (counted) void fetch("/api/campaign-event", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify(counted) }).catch(() => undefined);
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  return null;
}
