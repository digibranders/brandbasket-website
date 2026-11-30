// lib/campaign-redirect.ts: where /o/CODE sends a visitor (plan 67, sections 3.1 and 3.7).
import { ECOMMERCE_CAMPAIGN_PATH } from "@/content/ecommerce-campaign";
import type { Campaign } from "@/lib/campaign";

interface Tag {
  readonly source: string;
  readonly medium: string;
}

/** A copy of CAMPAIGN_TAGS in the platform console (apps/admin/lib/marketing-settings-view.ts), which shows these same tags in Settings. */
const TAGS: Readonly<Record<string, Tag>> = {
  ad: { source: "instagram", medium: "paid_social" },
  standee: { source: "print", medium: "qr" },
  partner: { source: "partner", medium: "referral" },
  whatsapp: { source: "whatsapp", medium: "broadcast" },
  email: { source: "email", medium: "newsletter" },
  event: { source: "event", medium: "offline" },
  other: { source: "other", medium: "link" },
};

const OTHER_TAG: Tag = { source: "other", medium: "link" };

/** The offer's page with the code, the QR marker when it was the QR link, and the tags for the campaign's type. A campaign of any state keeps its code: a paused or ended one shows the standard price. */
export function campaignRedirectPath(campaign: Pick<Campaign, "code" | "type"> | null, qr: boolean): string {
  if (campaign === null) return ECOMMERCE_CAMPAIGN_PATH;
  const tag = TAGS[campaign.type] ?? OTHER_TAG;
  const query = new URLSearchParams({ c: campaign.code });
  if (qr) query.set("s", "q");
  query.set("utm_source", tag.source);
  query.set("utm_medium", tag.medium);
  query.set("utm_campaign", campaign.code);
  return `${ECOMMERCE_CAMPAIGN_PATH}?${query}`;
}
