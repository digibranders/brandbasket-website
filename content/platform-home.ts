// content/platform-home.ts
// Copy for the AI-platform homepage. Word for word from the owner's Homepage_Copy_Final.docx (2026-11-06), with
// [Brand Name] set to Brandbasket. SEO is left off the homepage, as in the doc (owner, 2026-11-06); its service page stays.
// The words inside the example pictures (the service previews, the review list) are sample UI text and go
// to the owner before release. The main buttons open the basket, like every main button on the site, so they carry a
// label and no address.
import { type Currency, formatMoney } from "@/lib/currency";
import { MONITORING, monitoringPrice, PLANS, type PlanId, planPrice } from "@/lib/pricing";
import { ECOMMERCE_HERO, ECOMMERCE_LABEL, ECOMMERCE_PATH } from "./ecommerce";
import { homeFaqFor } from "./home";
import { pricingFaq } from "./pricing";
import { SERVICE_PAGES } from "./services";
import type { FaqItem } from "./types";
import { buildPricesLine } from "./home";

/** Where "talk to a person" buttons go. There is no demo booking flow yet, so Book a Demo opens the contact page too. */
const CONTACT_HREF = "/contact";

function servicePath(id: PlanId): string {
  const page = SERVICE_PAGES.find((p) => p.id === id);
  if (!page) throw new RangeError(`No service page for plan ${id}`);
  return page.path;
}

export const PLATFORM_HERO = {
  headline: "Your Entire Digital Presence.",
  headlineAccent: "Managed with AI.",
  body: "Your website or online store, social media and paid ads in one platform. Run it yourself, or let our experts run it for you.",
  primary: { label: "Get Started" },
  secondary: { label: "Book a Demo", href: CONTACT_HREF },
} as const;

export type HomeServiceId = "website" | "social" | "ads";

export interface HomeService {
  readonly id: HomeServiceId;
  readonly name: string;
  /** The name on a small chip (homepage step 1). */
  readonly short: string;
  readonly body: string;
  readonly capabilities: readonly string[];
  readonly cta: string;
  readonly href: string;
}

/** "Four Services." since the ecommerce panel joined the showcase (owner, 2026-12-05). */
export const SERVICES_HEADING = { lead: "Four Services.", accent: "One Platform." } as const;

export const HOME_SERVICES: readonly HomeService[] = [
  {
    id: "website",
    name: "Business Website Management",
    short: "Website",
    body: "Build, update and manage your website with AI, without the complexity.",
    capabilities: ["Website creation", "Content updates", "Analytics"],
    cta: "Explore Business Website",
    href: servicePath("website"),
  },
  {
    id: "social",
    name: "Social Media Management",
    short: "Social media",
    body: "Plan, create and publish posts, and keep your channels active without spending hours on content.",
    capabilities: ["Content creation", "Scheduling", "Publishing", "Analytics"],
    cta: "Explore Social Media Management",
    href: servicePath("social"),
  },
  {
    id: "ads",
    name: "Paid Ads Management",
    short: "Paid ads",
    body: "Plan campaigns, create ads and track performance, all in one place.",
    capabilities: ["Ad creation", "Campaign management", "Optimisation", "Reporting"],
    cta: "Explore Paid Ads Management",
    href: servicePath("ads"),
  },
];

/** A panel in the services showcase. An ecommerce store is a kind of Website Management plan, not a plan of its own, so it has a panel here but no place in HOME_SERVICES, the basket or the plan cards. */
export type ShowcaseId = HomeServiceId | "ecommerce";

export interface ShowcaseService extends Omit<HomeService, "id" | "short"> {
  readonly id: ShowcaseId;
}

/** The ecommerce panel (owner, 2026-12-05). The body is the approved line from the ecommerce page; the capabilities and the button are new words for the owner. */
const ECOMMERCE_SERVICE: ShowcaseService = {
  id: "ecommerce",
  name: `${ECOMMERCE_LABEL} Management`,
  body: ECOMMERCE_HERO.body,
  capabilities: ["Store creation", "Checkout and payments", "Shipping", "Order management"],
  cta: `Explore ${ECOMMERCE_LABEL}`,
  href: ECOMMERCE_PATH,
};

/** The showcase panels in order: the two kinds of website first, then social media and paid ads. */
export const SHOWCASE_SERVICES: readonly ShowcaseService[] = [
  ...HOME_SERVICES.filter((service) => service.id === "website"),
  ECOMMERCE_SERVICE,
  ...HOME_SERVICES.filter((service) => service.id !== "website"),
];

export const MODES = {
  heading: "Do It Yourself.",
  headingAccent: "Or Done For You.",
  diy: {
    title: "Do It Yourself",
    body: "AI-powered tools to manage your website or online store, social media and ads. You stay in control. AI does the heavy lifting.",
    cta: { label: "Start Managing Yourself" },
  },
  dfy: {
    title: "Done For You",
    body: "Our experts manage your website or online store, social media and ads, so you can focus on your business.",
    addOn: "Available as a paid add-on for individual services.",
    cta: { label: "Talk to Our Team", href: CONTACT_HREF },
    photoAlt: "A Brandbasket team member with a headset, smiling at her desk",
  },
} as const;

export interface WhyPoint {
  readonly lead: string;
  readonly rest: string;
}

export const WHY = {
  heading: "Less Effort.",
  headingAccent: "More Control.",
  points: [
    { lead: "Work smarter.", rest: "AI handles content creation and routine tasks." },
    { lead: "Save time.", rest: "Cut repetitive manual work across every channel." },
    { lead: "Stay in control.", rest: "Manage everything from one platform." },
    { lead: "Scale easily.", rest: "Do more without increasing your workload." },
  ] satisfies readonly WhyPoint[],
} as const;

export const WHO = {
  heading: "Built for Businesses That Want to",
  headingAccent: "Grow Online.",
  segments: ["Startups", "Small businesses", "Professional services", "Retail and e-commerce", "Restaurants and hospitality", "Growing companies"],
} as const;

export interface HowStep {
  readonly title: string;
  readonly body: string;
}

export const HOW = {
  heading: "Up and Running in",
  headingAccent: "Three Steps.",
  steps: [
    { title: "Choose your services", body: "A business website or online store, social media, paid ads, or all three." },
    { title: "Choose how you manage", body: "Use the platform yourself, or let our experts manage it." },
    { title: "Create, publish and improve", body: "Manage your activities with AI, track performance and keep getting better." },
  ] satisfies readonly HowStep[],
  /** Step 1's chips add plans to the basket; step 2 links to the two ways; step 3 opens the basket. New words for the owner. */
  waysLink: "Compare both ways",
  start: "Get Started",
} as const;

export const PLATFORM_FAQ_HEADING = { lead: "Frequently Asked", accent: "Questions" } as const;

/** The approved answer to a question the homepage or pricing FAQ already words, so the pages never give different answers. */
function approved(items: readonly FaqItem[], question: string): FaqItem {
  const item = items.find((candidate) => candidate.q === question);
  if (item === undefined) throw new RangeError(`No approved FAQ answer for "${question}"`);
  return item;
}

/** The homepage FAQ: ten questions at most, the ones a buyer asks before paying. The last six reuse the approved answers; the price answer is new copy for the owner. */
export function platformFaqFor(currency: Currency): readonly FaqItem[] {
  const home = homeFaqFor(currency);
  const pricing = pricingFaq(currency);
  const each = formatMoney(planPrice("website", currency), currency);
  return [
    { q: "What is Brandbasket?", a: "An AI-powered platform that helps businesses manage their website or online store, social media and paid advertising in one place." },
    { q: "Can I manage everything myself?", a: "Yes. The platform gives you AI-powered tools to run your digital presence without an agency." },
    { q: "Do you offer managed services?", a: "Yes. Our team can manage your digital presence for you. It's available as a paid add-on." },
    { q: "Can I use just one service?", a: "Yes. Choose one service or combine them, whatever suits your business." },
    {
      q: "How much does it cost?",
      a: `${PLANS.website.name}, ${PLANS.social.name} and ${PLANS.ads.name} are ${each} a month each${currency === "INR" ? ", GST included" : ""}, billed monthly, except an ecommerce store, which is ${formatMoney(planPrice("website", currency, "ecommerce"), currency)} a month. Building a website is a one-time price: ${buildPricesLine(currency)}. ${MONITORING.name} is an optional extra at ${formatMoney(monitoringPrice(currency), currency)} a month.`,
    },
    approved(home, "Is the website really free?"),
    approved(home, "How long does it take to build my website?"),
    approved(pricing, "Is ad spend included?"),
    approved(home, "Who owns the domain and the content?"),
    approved(home, "Can I cancel?"),
  ];
}

export const FINAL_CTA = {
  heading: "Your Digital Presence",
  headingAccent: "Deserves Better.",
  body: "Website or online store, social media and paid ads. Managed with AI, in one place.",
  primary: { label: "Get Started Today" },
  secondary: { label: "Talk to Our Team", href: CONTACT_HREF },
} as const;

/** The homepage plans section (owner's image, 2026-11-06, in Brandbasket's own design). */
export const HOME_PRICING = {
  heading: "Grow Your Business with",
  headingAccent: "AI-Powered Management.",
  /** Printed above each plan name. */
  planPrefix: "AI-Powered",
  choose: { website: "Choose Website Plan", social: "Choose Social Media Plan", ads: "Choose Ads Plan" },
  start: "Get Started",
} as const satisfies { readonly choose: Readonly<Record<PlanId, string>> } & Record<string, unknown>;
