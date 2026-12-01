// lib/campaign-click.ts: which campaign count a tracked click is (plan 67). Client safe.
import type { ConversionEvent } from "@/lib/analytics";
import type { CLICK_EVENTS } from "@/lib/campaign-events";

type ClickEvent = (typeof CLICK_EVENTS)[number];

/** Where the offer page's "Book a store planning call" button reports itself (components/ecommerce-campaign/CampaignConversion.tsx). */
const BOOKING_LOCATION = "ecommerce_campaign_booking";
/** Every other call to action on the offer page ("See my price", "View my offer") scrolls to the price. */
const OFFER_PAGE_PREFIX = "ecommerce_campaign_";

/** The campaign event for a click the site already tracks, or null when it is not one the campaign counts. */
function campaignClickEvent(conversion: ConversionEvent): ClickEvent | null {
  if (conversion.name === "whatsapp_click") return "whatsapp_click";
  if (conversion.name !== "cta_click") return null;
  const { location } = conversion.properties;
  if (location === BOOKING_LOCATION) return "booking_start";
  return location.startsWith(OFFER_PAGE_PREFIX) ? "price_click" : null;
}

/** The body to send to /api/campaign-event for a click, or null when the page carries no campaign code (nothing is sent then). */
export function campaignClickBody(code: string | undefined, conversion: ConversionEvent): { readonly code: string; readonly event: ClickEvent } | null {
  const event = code ? campaignClickEvent(conversion) : null;
  return code && event ? { code, event } : null;
}

/** The `wa.me` links of the site, with no campaign page around them. */
const WHATSAPP_ORIGIN = "https://wa.me/";
const OPENER = "Hi BrandBasket!";

/**
 * The chat address a click should open on a page that carries a campaign code in its address (plan 67, 10.5): the message the link had
 * with ` Ref CODE` at the end, or a plain opener when the link had none. The link is left alone when it is not a `wa.me` link or already
 * names the code, so a page that builds its own message (the offer page) is never changed.
 */
export function whatsAppHrefWithRef(href: string, code: string): string {
  if (!href.startsWith(WHATSAPP_ORIGIN)) return href;
  const url = new URL(href);
  const text = url.searchParams.get("text") ?? "";
  if (text.toUpperCase().includes(`REF ${code}`)) return href;
  const message = text.trim() === "" ? `${OPENER} Ref ${code}` : `${text.trimEnd()} Ref ${code}`;
  return `${url.origin}${url.pathname}?text=${encodeURIComponent(message)}`;
}
