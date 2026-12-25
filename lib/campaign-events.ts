// lib/campaign-events.ts: sends one campaign count to the platform (plan 67, section 3.6). Server only: it holds the bearer token.
import { createHmac } from "node:crypto";
import { isBotAgent } from "@/lib/bots";
import { platformLeadsEnv } from "@/lib/env";
import type { PlatformLeadsEnv } from "@/lib/platform-leads";

export const VISIT_EVENTS = ["visit", "qr_visit"] as const;
/** The events a browser may ask the website to send (POST /api/campaign-event). */
export const CLICK_EVENTS = ["price_click", "whatsapp_click", "booking_start"] as const;
export type CampaignEvent = (typeof VISIT_EVENTS)[number] | (typeof CLICK_EVENTS)[number];

/** Counts are never worth holding anything up: a slow platform is dropped. */
const TIMEOUT_MS = 2_000;
const INDIA_OFFSET_MS = 330 * 60_000;

function clientIpFrom(headers: Pick<Headers, "get">): string {
  for (const name of ["x-vercel-forwarded-for", "x-forwarded-for"]) {
    const first = headers.get(name)?.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip")?.trim() ?? "";
}

/** The calendar day in India, as YYYY-MM-DD. */
export function indiaDay(now: Date): string {
  return new Date(now.getTime() + INDIA_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * Daily opaque visitor hash (first 16 bytes of HMAC-SHA256 in hex) keyed with the platform bearer token, the India day and
 * the campaign code. Raw IP and User-Agent stay on the website server, no cookie is set, and the hash cannot be linked
 * across days or campaigns.
 */
export function campaignVisitorHash({
  headers,
  env,
  code,
  now = new Date(),
}: {
  readonly headers: Pick<Headers, "get">;
  readonly env: PlatformLeadsEnv;
  readonly code: string;
  readonly now?: Date;
}): string | undefined {
  const ip = clientIpFrom(headers);
  const ua = headers.get("user-agent")?.trim() ?? "";
  if (ip === "" && ua === "") return undefined;
  return createHmac("sha256", env.token).update([indiaDay(now), code, ip, ua].join("\0")).digest("hex").slice(0, 32);
}

/** A person's own page view: not a crawler, and not a prefetch the browser made before anyone looked. */
export function isCountableVisit(headers: Headers): boolean {
  if (isBotAgent(headers)) return false;
  return headers.get("sec-purpose")?.includes("prefetch") !== true && headers.get("purpose") !== "prefetch" && headers.get("next-router-prefetch") === null;
}

/** `qr_visit` for the QR code's own link (`?s=q`), otherwise `visit`. Any other `s` is a plain visit. */
export function visitEvent(source: string | string[] | undefined): "visit" | "qr_visit" {
  return source === "q" ? "qr_visit" : "visit";
}

export interface SendOptions {
  /** Present on page/link visits so unique daily visitors can be deduplicated without cookies or sending IP/UA. */
  readonly headers?: Pick<Headers, "get">;
  /** For tests. */
  readonly now?: Date;
  readonly env?: PlatformLeadsEnv | null;
  readonly fetcher?: typeof fetch;
}

/** Posts one event for an already normalised code. Never throws; a failure is logged and ignored (the platform answers 204 whatever it did with it). */
export async function sendCampaignEvent(code: string, event: CampaignEvent, options: SendOptions = {}): Promise<void> {
  try {
    const env = options.env === undefined ? platformLeadsEnv() : options.env;
    if (env === null) return;
    const visitor =
      (event === "visit" || event === "qr_visit") && options.headers !== undefined
        ? campaignVisitorHash({ headers: options.headers, env, code, now: options.now })
        : undefined;
    const body = visitor === undefined ? { code, event } : { code, event, visitor };
    const response = await (options.fetcher ?? fetch)(`${env.url}/api/campaign-events`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${env.token}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) console.error("campaign event: platform answered", response.status);
  } catch (error) {
    console.error("campaign event: not sent", error instanceof Error ? error.name : "unknown");
  }
}
