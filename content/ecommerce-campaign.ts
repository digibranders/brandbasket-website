import { type Currency, formatMoney } from "@/lib/currency";
import type { FaqItem } from "./types";

export const ECOMMERCE_CAMPAIGN_PATH = "/ecommerce-store-offer";

const WHATSAPP_OPENERS = {
  instagram: "I saw your ad on Instagram",
  "building-standee": "I scanned the QR code on your standee in our building",
} as const;

export type CampaignSource = keyof typeof WHATSAPP_OPENERS;

const SOURCE_ALIASES: ReadonlyMap<string, CampaignSource> = new Map([
  ["instagram", "instagram"],
  ["ig", "instagram"],
  ["building-standee", "building-standee"],
  ["standee", "building-standee"],
]);

/** Only recognized sources can add a first-person statement to the message. */
export function campaignSource(source: unknown, utmSource?: unknown): CampaignSource | null {
  function lookup(value: unknown): CampaignSource | undefined {
    return typeof value === "string" ? SOURCE_ALIASES.get(value.trim().toLowerCase()) : undefined;
  }
  return lookup(source) ?? lookup(utmSource) ?? null;
}

/** The platform's two WhatsApp messages for a campaign (`{discount}` still to fill), each ending ` Ref CODE`. */
export interface CampaignWhatsAppTemplates {
  readonly opener: string;
  readonly withDiscount: string;
}

export interface CampaignMessageInput {
  /** The old `?source=` arrival, used only when the platform sent no templates. */
  readonly source: CampaignSource | null;
  readonly code: string | null;
  readonly templates: CampaignWhatsAppTemplates | null;
  /** The campaign discount in the visitor's currency, in whole units, or null when they have no offer. */
  readonly discount: number | null;
  readonly currency: Currency;
  readonly optedIn?: boolean;
}

/**
 * The first WhatsApp message. The platform's wording when the campaign was read; otherwise built-in wording that names no amount
 * (a discount is never invented). It ends with ` Ref CODE` whenever a code is known, so the chat can be found by it.
 */
export function campaignWhatsAppMessage({ source, code, templates, discount, currency, optedIn = false }: CampaignMessageInput): string {
  const ref = code === null ? "" : ` Ref ${code}`;
  const choice = optedIn ? " I opted in to the video testimonial offer and can share my experience after launch." : "";
  if (templates !== null) {
    // A replacer function: a dollar amount such as "$500" would otherwise be read as a replacement pattern.
    let text = discount === null ? templates.opener : templates.withDiscount.replace("{discount}", () => formatMoney(discount, currency));
    if (ref !== "" && text.endsWith(ref)) text = text.slice(0, -ref.length);
    return `${text}${choice}${ref}`;
  }
  const intro = source === null ? "" : `${WHATSAPP_OPENERS[source]} and `;
  return `Hi BrandBasket! ${intro}I'm interested in your managed Ecommerce Store.${choice} Can you tell me more?${ref}`;
}

export const CAMPAIGN_FAQ: readonly FaqItem[] = [
  { q: "What happens on the store planning call?", a: "We talk through your products, payment and delivery needs, and what it would take to launch. Bring your catalog or an existing store link if you have one." },
  { q: "When do I record the testimonial?", a: "We invite you after your store is live and you have used it. The discount is applied when you opt in. We ask permission separately before publishing a video." },
  { q: "What do I bring to the build?", a: "Bring your logo, product photos, descriptions and prices. We agree on catalog size, payment provider and shipping setup before work starts." },
  { q: "Can you move my existing store?", a: "We can scope a migration after reviewing your catalog, existing platform and data. Larger migrations, integrations and third-party fees are quoted separately." },
  { q: "Who handles orders and returns?", a: "Your team manages stock, dispatch and returns. BrandBasket sets up the agreed store options and maintains the website." },
];

export const CAMPAIGN_STEPS = [
  { when: "Plan the store", what: "Agree the catalog, payment methods and delivery setup with our team." },
  { when: "Test the preview", what: "Review the working store and place a test order before launch." },
  { when: "Go live", what: "Connect your domain, learn how to run the store and start taking orders." },
] as const;
