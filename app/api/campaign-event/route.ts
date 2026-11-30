// app/api/campaign-event/route.ts: the browser's way to count a click on a campaign page (plan 67, section 3.7). The token stays on the server.
import { z } from "zod";
import { normaliseCode } from "@/lib/campaign-code";
import { CLICK_EVENTS, sendCampaignEvent } from "@/lib/campaign-events";
import { clientKey, rateLimit } from "@/lib/security/rateLimit";

export const runtime = "nodejs";

/** `{ "code": "K7Q2MX", "event": "price_click" }` is under 100 bytes. */
const MAX_BODY_BYTES = 1_024;
const NO_CONTENT = { status: 204, headers: { "Cache-Control": "no-store" } } as const;

const bodySchema = z.object({ code: z.string().max(12), event: z.enum(CLICK_EVENTS) });

export async function POST(request: Request): Promise<Response> {
  const limit = rateLimit(`campaign-event:${clientKey(request)}`, 60, 60_000);
  if (!limit.allowed) return new Response(null, { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": String(limit.retryAfter) } });

  let raw: string;
  try { raw = await request.text(); } catch { return new Response(null, { status: 400 }); }
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) return new Response(null, { status: 413 });

  let body: unknown;
  try { body = JSON.parse(raw); } catch { return new Response(null, { status: 400 }); }
  const parsed = bodySchema.safeParse(body);
  const code = parsed.success ? normaliseCode(parsed.data.code) : null;
  if (!parsed.success || code === null) return new Response(null, { status: 400 });

  await sendCampaignEvent(code, parsed.data.event);
  return new Response(null, NO_CONTENT);
}
