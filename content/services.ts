// content/services.ts
// Copy for the three service pages (/services/business-website, /services/social-media-management, /services/paid-ads-management).
// The social and ads pages replaced Social Media and Ads and Local SEO + AEO with the AI-powered plans (owner, 2026-11-06).
// New copy: it goes to the owner before it ships (2026-10-26). Every price, percentage and cap is built from lib/pricing.ts for the page's currency (rupees with GST included, dollars with no tax named),
// and the lists of what is and is not included come from content/pricing.ts so the pricing cards and these pages agree.
import { type Currency, formatMoney } from "@/lib/currency";
import { extrasFor, planPrice, siteBuildPrice, type PlanId, PLANS } from "@/lib/pricing";
import { CANCEL_ANSWER } from "./legal/cancellation";
import { adSpendAnswer, NO_GUARANTEE_ANSWER, planColumns } from "./pricing";
import type { FaqItem } from "./types";

export type ServiceIconKey =
  | "FileText"
  | "Phone"
  | "ShieldCheck"
  | "LockKey"
  | "Headset"
  | "InstagramLogo"
  | "MapPin"
  | "Star"
  | "Megaphone"
  | "ChartLineUp"
  | "MagnifyingGlass"
  | "Article"
  | "Buildings"
  | "Question";

export interface ServiceGroup {
  readonly icon: ServiceIconKey;
  readonly title: string;
  readonly items: readonly string[];
}

export interface ServiceSituation {
  readonly title: string;
  readonly body: string;
}

/** A block that sets one service apart: the free build or what AEO is. */
export interface ServiceSpotlight {
  readonly kind: "offer" | "explainer";
  readonly heading: string;
  readonly body: readonly string[];
}

export interface ServicePageContent {
  readonly id: PlanId;
  /** The last part of the address: /services/<slug>. */
  readonly slug: string;
  readonly path: `/services/${string}`;
  /** Complete page title and description for search results (lib/seo/routes.ts). */
  readonly metaTitle: string;
  readonly metaDescription: string;
  readonly h1: string;
  readonly lede: string;
  readonly who: { readonly heading: string; readonly items: readonly ServiceSituation[] };
  /** The website page's list of pages. Social and Ads show how the work runs instead (content/social-page.ts, content/ads-page.ts). */
  readonly does?: { readonly heading: string; readonly lede: string; readonly groups: readonly ServiceGroup[] };
  /** Left out when a service has nothing to set apart (Ads). */
  readonly spotlight?: ServiceSpotlight;
  readonly limits: { readonly heading: string; readonly lede: string; readonly items: readonly string[] };
  readonly faq: readonly FaqItem[];
}

/** The words under "Not included" on the pricing card of a plan, so the two never differ. */
function excludesOf(id: PlanId, currency: Currency): readonly string[] {
  const column = planColumns(currency).find((plan) => plan.id === id);
  if (!column) throw new RangeError(`No pricing column for ${id}`);
  return column.excludes;
}

/** Rupee prices carry GST and say so; dollar prices never mention a tax. */
function gstNote(currency: Currency): string {
  return currency === "INR" ? ", GST included" : "";
}

function buildServicePages(currency: Currency): readonly ServicePageContent[] {
  const WEBSITE_PRICE = formatMoney(planPrice("website", currency), currency);
  const GST_NOTE = gstNote(currency);
  const extras = extrasFor(currency);
  const adCap = formatMoney(extras.adBudgetCap, currency);
  const hour = formatMoney(extras.hour, currency);
  const perReel = formatMoney(extras.reel, currency);

  return [
    {
      id: "website",
      slug: "business-website",
      path: "/services/business-website",
      metaTitle: "Business Website Design & Management | BrandBasket",
      metaDescription: "Get a business website of up to 10 pages. BrandBasket builds, hosts, secures and updates your website, with two small edits included each month.",
      h1: "A website for your business, looked after every month.",
      lede: `We design up to 10 pages and put them online. Then we keep them hosted, secure and up to date, so you never deal with the technical side.`,
      who: {
        heading: "Who it is for.",
        items: [
          { title: "You have no website yet", body: "Customers look you up before they visit. We build a site they can trust and put it online." },
          { title: "You do not want the technical work", body: "Hosting, security, backups and updates are ours. You tell us what to change." },
          { title: "You want one clear monthly cost", body: `${WEBSITE_PRICE} a month covers everything below${GST_NOTE}. Anything outside the plan is quoted before we start.` },
        ],
      },
      does: {
        heading: "What we do.",
        lede: "What the build covers, and what the monthly plan keeps doing.",
        groups: [
          { icon: "Phone", title: "Ways for customers to reach you", items: ["Contact and enquiry forms", "Click-to-call buttons", "WhatsApp click-to-chat", "Every enquiry emailed to you"] },
          { icon: "ShieldCheck", title: "Kept safe and online", items: ["Hosting and SSL that stays valid", "Regular backups", "Security updates", "Uptime monitoring"] },
          { icon: "LockKey", title: "Privacy done properly", items: ["A privacy policy written for your business", "Privacy notices on your forms", "Consent where the law requires it", ...(currency === "INR" ? ["DPDP Act readiness support"] : [])] },
          { icon: "Headset", title: "A person to ask", items: ["Human support when you need it", "2 edits a month, 15 minutes each", "A monthly website health report"] },
          { icon: "FileText", title: "10 pages for the website", items: ["Home Page", "About Us", "Services Overview", "Individual Service Pages", "Contact Us", "Pricing", "Case Studies / Portfolio", "Blog / Resources", "Privacy Policy", "Terms and Conditions"] },
        ],
      },
      spotlight: {
        kind: "offer",
        heading: "One price to build it.",
        body: [`We design and build your website for a one-time price: ${formatMoney(siteBuildPrice("b2b", currency), currency)}. The monthly plan keeps it online, safe and up to date.`, "You can cancel anytime."],
      },
      limits: {
        heading: "What is not included.",
        lede: `So there are no surprises. Work outside the plan is quoted first, at ${hour} an hour.`,
        items: excludesOf("website", currency),
      },
      faq: [
        {
          q: "How much does a business website cost?",
          a: `Building it is a one-time price: ${formatMoney(siteBuildPrice("b2b", currency), currency)}. The monthly plan, ${WEBSITE_PRICE} a month, keeps it hosted, secure and up to date.`,
        },
        {
          q: "What counts as an edit?",
          a: `A small change that takes about 15 minutes, such as new opening hours, a changed price or a swapped photo. You get 2 a month. Bigger changes, new pages or a redesign are quoted first, at ${hour} an hour.`,
        },
        {
          q: "How long does it take?",
          a: "Your website goes live within 7 working days of you sending your details and making your first payment. It can take a little longer if we are waiting on content from you or on your domain being connected.",
        },
        {
          q: "Do I need my own domain?",
          a: "You register and pay for your own domain, so it is always in your name. No domain yet? We set your website up on a temporary one for free until you have one.",
        },
        { q: "Can I cancel?", a: CANCEL_ANSWER },
      ],
    },
    {
      id: "social",
      slug: "social-media-management",
      path: "/services/social-media-management",
      metaTitle: "Social Media Management with AI | Brandbasket",
      metaDescription: "AI writes your posts and pictures from your own website. You approve them, they go out every week on Instagram, Facebook, LinkedIn and Google.",
      h1: "Posts that go out on time, made with AI.",
      lede: "AI learns your business from your website and writes a week of posts at a time. You approve them, and they go out on Instagram, Facebook, LinkedIn and Google.",
      who: {
        heading: "Who it is for.",
        items: [
          { title: "You know you should post, but never have the time", body: "AI writes a week of posts at a time, and they go out on the days you choose." },
          { title: "Your pages look quiet or out of date", body: "Fresh posts and pictures every week show customers a business that is open." },
          { title: "You cannot tell what is working", body: "Numbers for every post update each day, and a monthly report says what worked." },
        ],
      },
      spotlight: {
        kind: "explainer",
        heading: "Only true things about your business.",
        body: [
          "Every fact AI finds on your website comes to you first. You confirm it or remove it before it is used in a post.",
          "Claims such as awards, ratings or numbers wait until you can back them up, so your posts stick to what you have confirmed.",
        ],
      },
      limits: {
        heading: "What is not included.",
        lede: "So there are no surprises.",
        items: excludesOf("social", currency),
      },
      faq: [
        {
          q: "Where do the posts come from?",
          a: "From your own website. AI reads your public pages once, learns what you sell and how you talk about it, and writes posts from that. You confirm the facts it found before they are used.",
        },
        {
          q: "Which platforms do you post to?",
          a: "Four: Instagram (a business or creator account), your Facebook Page, LinkedIn and your Google Business Profile. You connect them once and choose which ones to use.",
        },
        {
          q: "Can I post about an offer or a festival?",
          a: "Yes. Each week you can add one topic of your own, such as a sale, a new product or a festival greeting. It is written and drawn like the rest.",
        },
        {
          q: "What if I do not like a post?",
          a: "Send it back with a note, or ask for a new picture. You can also drop a topic before anything is made for it.",
        },
        {
          q: "Are reels included?",
          a: `Yes. One reel a week is part of the plan. Extra reels or longer video edits are ${perReel} per reel, quoted before we start.`,
        },
        {
          q: "Do I need the website plan?",
          a: `No. Every plan can be bought on its own, at the same price.`,
        },
        {
          q: "Do you guarantee followers, leads or sales?",
          a: NO_GUARANTEE_ANSWER,
        },
        { q: "Can I cancel?", a: CANCEL_ANSWER },
      ],
    },
    {
      id: "ads",
      slug: "paid-ads-management",
      path: "/services/paid-ads-management",
      metaTitle: "Paid Ads Management with AI | Brandbasket",
      metaDescription: "Facebook and Instagram ads with AI ad copy and creatives, set up, optimised and kept within your budget, with a report in plain words every month.",
      h1: "Ads that bring enquiries, run for you.",
      lede: `We set up your Facebook and Instagram ads with AI copy and creatives, manage up to ${adCap} a month of your budget and show you the results every month.`,
      who: {
        heading: "Who it is for.",
        items: [
          { title: "You have boosted posts and cannot tell what worked", body: "We plan, set up and launch campaigns with a clear goal, and show the result in a report." },
          { title: "Making ads takes too long", body: "AI drafts ad copy and creatives for you to approve, so campaigns go live sooner." },
          { title: "Your budget runs out early, or never gets spent", body: "We manage spend and bids so your budget lasts the month." },
        ],
      },
      limits: {
        heading: "What is not included.",
        lede: "So there are no surprises.",
        items: excludesOf("ads", currency),
      },
      faq: [
        {
          q: "When can I start?",
          a: `${PLANS.ads.name} opens soon. Message us on WhatsApp and we will tell you when it does.`,
        },
        {
          q: "Which platforms do you run ads on?",
          a: "Facebook and Instagram, through Meta's own ad system.",
        },
        {
          q: "Do I see the ads before they run?",
          a: "Yes. Every ad comes to you first, and nothing goes live until you say yes.",
        },
        {
          q: "Is ad spend included?",
          a: adSpendAnswer(currency),
        },
        {
          q: "Do I need the website plan?",
          a: `No. Every plan can be bought on its own, at the same price.`,
        },
        {
          q: "Do you guarantee leads or sales?",
          a: NO_GUARANTEE_ANSWER,
        },
        { q: "Can I cancel?", a: CANCEL_ANSWER },
      ],
    },
  ];
}

/** Where a service page lives. It does not depend on the currency, so routes, sitemaps and links can use it without one. */
export interface ServicePageRef {
  readonly id: PlanId;
  readonly slug: string;
  readonly path: `/services/${string}`;
}

const SERVICE_PAGES_BY_CURRENCY: Readonly<Record<Currency, readonly ServicePageContent[]>> = {
  INR: buildServicePages("INR"),
  USD: buildServicePages("USD"),
};

/** Every service page, in order, with only the fields that are the same in both currencies. */
export const SERVICE_PAGES: readonly ServicePageRef[] = SERVICE_PAGES_BY_CURRENCY.INR.map(({ id, slug, path }) => ({ id, slug, path }));

/** The three pages, with their copy and prices in one currency. */
export function servicePages(currency: Currency): readonly ServicePageContent[] {
  return SERVICE_PAGES_BY_CURRENCY[currency];
}

/** The page for a slug in a currency, or undefined for an address that is not a service page. */
export function servicePageBySlug(slug: string, currency: Currency): ServicePageContent | undefined {
  return servicePages(currency).find((page) => page.slug === slug);
}

/** The page of a plan in a currency. Every plan has one. */
export function servicePageFor(id: PlanId, currency: Currency): ServicePageContent {
  const page = servicePages(currency).find((candidate) => candidate.id === id);
  if (!page) throw new RangeError(`No service page for ${id}`);
  return page;
}

/** Where the page of a plan lives (the same in both currencies). */
export function servicePageRefFor(id: PlanId): ServicePageRef {
  const ref = SERVICE_PAGES.find((candidate) => candidate.id === id);
  if (!ref) throw new RangeError(`No service page for ${id}`);
  return ref;
}

/** Copy around the sections that is the same on every service page and in both currencies. */
export const SERVICE_COPY = {
  breadcrumb: "Services",
  start: "Start my plan",
  /** The site's own "View pricing" label, short enough to sit beside the main button on a phone. */
  compare: "View pricing",
  faqHeading: "Questions about this plan.",
  exploreMore: "Explore more",
} as const;

/** The unit printed under a plan price: rupee prices carry GST and say so; dollar prices never mention a tax. */
export function serviceMoneyCopy(currency: Currency): { readonly perMonth: string } {
  return { perMonth: currency === "INR" ? "a month, GST included" : "a month" };
}
