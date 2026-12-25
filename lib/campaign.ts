// lib/campaign.ts: reads one marketing campaign from the platform (plan 67, section 3.6). Server only: it holds the bearer token.
// Remembered in memory for at most 60 seconds, not in the shared data cache, which hands out an old answer first and refreshes after. Every failure returns null, so a page never breaks and never invents an offer.
import { z } from "zod";
import { normaliseCode } from "@/lib/campaign-code";
import { indiaDay } from "@/lib/campaign-events";
import type { Currency } from "@/lib/currency";
import { platformLeadsEnv } from "@/lib/env";
import type { PlatformLeadsEnv } from "@/lib/platform-leads";
import type { CampaignTerms } from "@/lib/pricing";

const KNOWN_TTL_MS = 60_000;
const TIMEOUT_MS = 3_000;
/** An unknown code is remembered too: a scanner cannot cause one platform call per request. */
const UNKNOWN_TTL_MS = 30_000;
const REMEMBERED_MAX = 500;

/** A discount and optional custom monthly maintenance price per currency in whole major units; null when that currency has no offer. */
const termsSchema = z
  .object({
    campaign: z.number().int().min(0),
    testimonial: z.number().int().min(0),
    monthly: z.number().int().positive().nullable().optional().default(null),
  })
  .nullable();

export const campaignSchema = z.object({
  code: z.string().min(1),
  type: z.string().min(1),
  offer: z.string().min(1),
  /** Where /o/CODE sends the visitor. A platform that does not send it yet, or a value this site does not know, means the offer page. */
  destination: z.string().default("offer_page"),
  state: z.enum(["live", "paused", "ended"]),
  endsOn: z.string().nullable(),
  whatsapp: z.object({ opener: z.string().min(1), withDiscount: z.string().min(1) }),
  terms: z.object({ INR: termsSchema, USD: termsSchema }),
});

export type Campaign = z.infer<typeof campaignSchema>;

export interface CampaignFetchOptions {
  /** For tests. */
  readonly env?: PlatformLeadsEnv | null;
  readonly fetcher?: typeof fetch;
  readonly now?: () => number;
}

/** The platform's last answer for a code, or null for a code it does not know. A failure is never kept. */
const remembered = new Map<string, { readonly campaign: Campaign | null; readonly until: number }>();

function remember(key: string, campaign: Campaign | null, until: number, now: number): void {
  if (remembered.size >= REMEMBERED_MAX) {
    for (const [stored, entry] of remembered) if (entry.until <= now) remembered.delete(stored);
    if (remembered.size >= REMEMBERED_MAX) remembered.clear();
  }
  remembered.set(key, { campaign, until });
}

function platformEnv(): PlatformLeadsEnv | null {
  try {
    return platformLeadsEnv();
  } catch (error) {
    console.error("campaign: platform settings", error instanceof Error ? error.message : "unknown");
    return null;
  }
}

async function readCampaign(key: string, options: CampaignFetchOptions): Promise<Campaign | null> {
  const now = (options.now ?? Date.now)();
  const known = remembered.get(key);
  if (known !== undefined && known.until > now) return known.campaign;
  const env = options.env === undefined ? platformEnv() : options.env;
  if (env === null) return null;
  try {
    const response = await (options.fetcher ?? fetch)(`${env.url}/api/campaigns/${key}`, {
      headers: { authorization: `Bearer ${env.token}`, accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (response.status === 404) {
      remember(key, null, now + UNKNOWN_TTL_MS, now);
      return null;
    }
    if (!response.ok) {
      console.error("campaign: platform answered", response.status);
      return null;
    }
    const parsed = campaignSchema.safeParse(await response.json());
    if (!parsed.success) {
      console.error("campaign: unexpected answer from the platform");
      return null;
    }
    remember(key, parsed.data, now + KNOWN_TTL_MS, now);
    return parsed.data;
  } catch (error) {
    console.error("campaign: platform unreachable", error instanceof Error ? error.name : "unknown");
    return null;
  }
}

/** The campaign for a code, or null when the code is not valid, unknown, or the platform does not answer. A paused or ended campaign still returns. */
export async function getCampaign(code: string, options: CampaignFetchOptions = {}): Promise<Campaign | null> {
  const normalised = normaliseCode(code);
  return normalised === null ? null : readCampaign(normalised, options);
}

/** The campaign shown to visits with no code, or null when none is set or the platform does not answer. */
export function getDefaultCampaign(options: CampaignFetchOptions = {}): Promise<Campaign | null> {
  return readCampaign("default", options);
}

export interface CampaignOffer {
  /** The discounts for the visitor's currency; null is the standard price. */
  readonly terms: CampaignTerms | null;
  /** The code to attribute the visit to: the campaign's own, or the one in the address when the campaign could not be read. */
  readonly code: string | null;
  readonly templates: Campaign["whatsapp"] | null;
}

/** What the page shows for a campaign read (or not read). Only a live campaign discounts, through its last day in India; a paused or ended one still keeps its code. */
export function campaignOffer(campaign: Campaign | null, urlCode: string | null, currency: Currency, now: Date = new Date()): CampaignOffer {
  const live = campaign?.state === "live" && (campaign.endsOn === null || campaign.endsOn >= indiaDay(now));
  return { terms: live ? campaign.terms[currency] : null, code: campaign?.code ?? urlCode, templates: campaign?.whatsapp ?? null };
}
