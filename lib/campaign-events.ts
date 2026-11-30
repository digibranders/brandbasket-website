// lib/campaign-events.ts: sends one campaign count to the platform (plan 67, section 3.6). Server only: it holds the bearer token.
import { userAgent } from "next/server";
import { platformLeadsEnv } from "@/lib/env";
import type { PlatformLeadsEnv } from "@/lib/platform-leads";

export const VISIT_EVENTS = ["visit", "qr_visit"] as const;
/** The events a browser may ask the website to send (POST /api/campaign-event). */
export const CLICK_EVENTS = ["price_click", "whatsapp_click", "booking_start"] as const;
export type CampaignEvent = (typeof VISIT_EVENTS)[number] | (typeof CLICK_EVENTS)[number];

/** Counts are never worth holding anything up: a slow platform is dropped. */
const TIMEOUT_MS = 2_000;

/** A person's own page view: not a crawler, and not a prefetch the browser made before anyone looked. */
export function isCountableVisit(headers: Headers): boolean {
  if (userAgent({ headers }).isBot) return false;
  return headers.get("sec-purpose")?.includes("prefetch") !== true && headers.get("purpose") !== "prefetch" && headers.get("next-router-prefetch") === null;
}

/** `qr_visit` for the QR code's own link (`?s=q`), otherwise `visit`. Any other `s` is a plain visit. */
export function visitEvent(source: string | string[] | undefined): "visit" | "qr_visit" {
  return source === "q" ? "qr_visit" : "visit";
}

export interface SendOptions {
  /** For tests. */
  readonly env?: PlatformLeadsEnv | null;
  readonly fetcher?: typeof fetch;
}

/** Posts one event for an already normalised code. Never throws; a failure is logged and ignored (the platform answers 204 whatever it did with it). */
export async function sendCampaignEvent(code: string, event: CampaignEvent, options: SendOptions = {}): Promise<void> {
  try {
    const env = options.env === undefined ? platformLeadsEnv() : options.env;
    if (env === null) return;
    const response = await (options.fetcher ?? fetch)(`${env.url}/api/campaign-events`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${env.token}` },
      body: JSON.stringify({ code, event }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) console.error("campaign event: platform answered", response.status);
  } catch (error) {
    console.error("campaign event: not sent", error instanceof Error ? error.name : "unknown");
  }
}
