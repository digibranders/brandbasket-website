// app/o/[code]/route.ts: the short address on QR codes and printed links (plan 67, section 3.7). Outside [currency]: proxy.ts leaves /o/ alone.
import { getCampaign } from "@/lib/campaign";
import { normaliseCode } from "@/lib/campaign-code";
import { campaignRedirectPath } from "@/lib/campaign-redirect";

interface Context {
  readonly params: Promise<{ readonly code: string }>;
}

/** The campaign page's address, never the short address, is what search should know; and a shared cache must not keep a redirect that follows the console. */
const HEADERS = { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" } as const;

export async function GET(request: Request, { params }: Context): Promise<Response> {
  const code = normaliseCode((await params).code);
  // An invalid code is never sent to the platform; an unknown one, or a platform that does not answer, shows the page with no offer attached.
  const campaign = code === null ? null : await getCampaign(code);
  const qr = new URL(request.url).searchParams.get("s") === "q";
  return new Response(null, { status: 307, headers: { ...HEADERS, Location: campaignRedirectPath(campaign, qr) } });
}
