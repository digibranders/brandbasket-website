// app/o/[code]/route.ts: the short address on QR codes and printed links (plan 67, section 3.7). Outside [currency]: proxy.ts leaves /o/ alone.
import { after } from "next/server";
import { getCampaign } from "@/lib/campaign";
import { normaliseCode } from "@/lib/campaign-code";
import { isCountableVisit, sendCampaignEvent, visitEvent } from "@/lib/campaign-events";
import { campaignRedirectPath, campaignWhatsAppUrl, countsAtShortLink, opensWhatsApp } from "@/lib/campaign-redirect";
import { currencyForCountry } from "@/lib/currency";

interface Context {
  readonly params: Promise<{ readonly code: string }>;
}

/** The campaign page's address, never the short address, is what search should know; and a shared cache must not keep a redirect that follows the console. */
const HEADERS = { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" } as const;

export async function GET(request: Request, { params }: Context): Promise<Response> {
  const code = normaliseCode((await params).code);
  // An invalid code is never sent to the platform; an unknown one, or a platform that does not answer, shows the page with no offer attached.
  const campaign = code === null ? null : await getCampaign(code);
  const source = new URL(request.url).searchParams.get("s") ?? undefined;
  if (campaign !== null && opensWhatsApp(campaign)) {
    // No page of ours is shown, so the scan is counted here, after the reply and with the same bot and prefetch rules as the offer page.
    if (isCountableVisit(request.headers)) after(() => sendCampaignEvent(campaign.code, visitEvent(source), { headers: request.headers }));
    const currency = currencyForCountry(request.headers.get("x-vercel-ip-country"));
    return new Response(null, { status: 307, headers: { ...HEADERS, Location: campaignWhatsAppUrl(campaign, currency) } });
  }
  // The offer page counts its own visit; any other page cannot, so the count is made here, once per scan or tap of the short link.
  if (campaign !== null && countsAtShortLink(campaign) && isCountableVisit(request.headers)) {
    after(() => sendCampaignEvent(campaign.code, visitEvent(source), { headers: request.headers }));
  }
  return new Response(null, { status: 307, headers: { ...HEADERS, Location: campaignRedirectPath(campaign, source === "q") } });
}
