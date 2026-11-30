import { normaliseCode } from "@/lib/campaign-code";
import type { ContactInput } from "@/lib/contact-schema";
import { LEGAL_TEXT_VERSION } from "@/lib/legal-version";
import type { PlanId } from "@/lib/pricing";
import { clientKey } from "@/lib/security/rateLimit";
import { ADS_KEYS, type Mobile, type StartInput } from "@/lib/start-schema";

/** Where the platform takes enquiries (its POST /api/leads), and the shared secret it checks (its LEADS_API_TOKEN). */
export interface PlatformLeadsEnv {
  readonly url: string;
  readonly token: string;
}

/** Long enough for the platform to answer; short enough that a slow platform never keeps the visitor waiting long. */
const TIMEOUT_MS = 5_000;
const MAX_PAGE_LENGTH = 200;

/** The page the form was sent from, as a path, or null. Only the path is kept: a query can carry personal data. */
export function pageOf(request: Request): string | null {
  const referer = request.headers.get("referer");
  if (referer === null) return null;
  try {
    return new URL(referer).pathname.slice(0, MAX_PAGE_LENGTH);
  } catch {
    return null;
  }
}

/** What the platform's contact intake takes (its contactEnquiryRequestSchema), without the page, which comes from the request. */
interface PlatformContact {
  readonly name: string;
  readonly business: string;
  readonly email: string;
  readonly phone: string;
  readonly city: string;
  readonly plans: readonly PlanId[];
  readonly message: string;
}

/** The platform's optional `campaign`, sent only when the visitor arrived with a valid code (anything else is dropped here, so a typo never reaches it). */
function campaignField(campaign: string | undefined): { readonly campaign?: string } {
  const code = campaign === undefined ? null : normaliseCode(campaign);
  return code === null ? {} : { campaign: code };
}

/** Posts one request body to the platform's lead intake. True when it was stored. Never throws; a failure is logged without any personal field. */
async function postLead(body: Record<string, unknown>, env: PlatformLeadsEnv, label: string): Promise<boolean> {
  try {
    const response = await fetch(`${env.url}/api/leads`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${env.token}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) console.error(`${label}: platform copy failed`, `status ${response.status}`);
    return response.ok;
  } catch (error) {
    console.error(`${label}: platform copy failed`, error instanceof Error ? error.name : "unknown");
    return false;
  }
}

/** Posts one contact enquiry to the platform. True when it was stored. */
function postContact(contact: PlatformContact, noticeVersion: string, request: Request, env: PlatformLeadsEnv, label: string, campaign: string | undefined): Promise<boolean> {
  return postLead({ kind: "contact", contact: { ...contact, page: pageOf(request) }, clientIp: clientKey(request), noticeVersion, ...campaignField(campaign) }, env, label);
}

/**
 * Copies an enquiry the team has already been emailed into the platform, so it shows in the staff console. Never throws:
 * the message is safe in the inbox whatever happens here, so a failure is logged without any personal field.
 */
export async function forwardEnquiry(lead: ContactInput, request: Request, env: PlatformLeadsEnv): Promise<void> {
  // The form no longer takes a basket; the platform's intake still wants the list.
  await postContact({ name: lead.name, business: lead.business, email: lead.email, phone: lead.phone ?? "", city: lead.city ?? "", plans: [], message: lead.message }, lead.noticeVersion, request, env, "contact", lead.campaign);
}

/** The ad page's business name until the sign-up asks for it: the platform's intake wants one. */
export const START_BUSINESS = "Not given yet";

/** The line the team reads first: that the visitor went on to payment, and which ad brought them. */
export function startMessage(ads: StartInput["ads"]): string {
  const asked = "Ad landing page. Going to payment.";
  const source = ADS_KEYS.flatMap((key) => (ads?.[key] ? [`${key}=${ads[key]}`] : [])).join(", ");
  return source === "" ? asked : `${asked} ${source}`;
}

/**
 * Sends an ad landing page lead to the staff console: someone on the way to payment, whom the team can follow up if they never
 * finish. Never throws, and the visitor is never held up by it.
 */
export async function forwardStart(lead: StartInput, mobile: Mobile, request: Request, env: PlatformLeadsEnv): Promise<boolean> {
  const contact: PlatformContact = {
    name: lead.name,
    business: START_BUSINESS,
    email: lead.email,
    phone: mobile.e164,
    city: "",
    plans: ["website"],
    message: startMessage(lead.ads),
  };
  return postContact(contact, lead.noticeVersion, request, env, "start", lead.campaign);
}

/** The call a visitor booked on the campaign page, as the platform's `campaign_booking` lead takes it (the page asks for nothing more). */
export interface CampaignBookingLead {
  readonly name: string;
  readonly email: string;
  /** An ISO date-time with an offset: when the booked call starts. */
  readonly start: string;
  readonly testimonialOptIn: boolean;
  /** The code the page carried, as typed; absent when it carried none. */
  readonly campaign?: string | null | undefined;
}

/**
 * Sends a booked call to the staff console as a lead (plan 67). The booking already stands, so this never throws and the
 * visitor is never told if it fails: it is logged without any personal field.
 */
export function forwardCampaignBooking(booking: CampaignBookingLead, request: Request, env: PlatformLeadsEnv): Promise<boolean> {
  const { name, email, start, testimonialOptIn } = booking;
  return postLead({ kind: "campaign_booking", name, email, start, testimonialOptIn, clientIp: clientKey(request), noticeVersion: LEGAL_TEXT_VERSION, ...campaignField(booking.campaign ?? undefined) }, env, "booking");
}
