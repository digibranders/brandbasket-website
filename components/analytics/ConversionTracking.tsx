"use client";
// components/analytics/ConversionTracking.tsx
import { track } from "@vercel/analytics";
import { useEffect } from "react";
import { pushConversion } from "@/components/consent/tags";
import { clickEvent } from "@/lib/analytics";
import { campaignClickBody, whatsAppHrefWithRef } from "@/lib/campaign-click";
import { campaignFromSearch } from "@/lib/campaign-code";

/**
 * One document listener reports clicks on links and buttons marked with trackAttrs(), so server-rendered buttons stay server
 * components. Capture phase, so it runs before a client-side navigation replaces the page.
 */
export function ConversionTracking(): null {
  useEffect(() => {
    const onClick = (event: MouseEvent): void => {
      // A page reached through a campaign link (?c=) puts the code in the chat message of any WhatsApp link on it, so the chat can be found by it.
      // The offer page has its own wrapper and builds its own message, so it is left alone.
      const chat = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href^='https://wa.me/']") : null;
      const pageCode = campaignFromSearch(window.location.search);
      if (chat && pageCode && !chat.closest("[data-campaign-code]")) chat.href = whatsAppHrefWithRef(chat.href, pageCode);
      const marked = event.target instanceof Element ? event.target.closest<HTMLElement>("a[data-track], button[data-track]") : null;
      const conversion = marked ? clickEvent(marked.dataset, marked instanceof HTMLAnchorElement ? marked.href : "") : null;
      if (!conversion) return;
      track(conversion.name, conversion.properties);
      pushConversion(conversion);
      // Only a page that carries a campaign code (CampaignChoice's wrapper, or ?c= in the address) counts the click for it.
      const counted = campaignClickBody(marked?.closest<HTMLElement>("[data-campaign-code]")?.dataset.campaignCode ?? pageCode, conversion);
      if (counted) void fetch("/api/campaign-event", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify(counted) }).catch(() => undefined);
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  return null;
}
