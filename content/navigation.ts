import { ECOMMERCE_LABEL, ECOMMERCE_PATH } from "./ecommerce";
import { DEFAULT_BASKET } from "@/lib/basket-store";
import { TOOLS } from "@/lib/consent";
import { type PlanId, PLANS } from "@/lib/pricing";
import { loginHref, signupHref } from "@/lib/signup";

// content/navigation.ts
export interface NavLink {
  readonly label: string;
  readonly href: string;
}

export interface ServiceNavLink extends NavLink {
  readonly id: PlanId | "ecommerce";
}

export const SERVICES_LABEL = "Services";

/** The Services menu, including the dedicated Ecommerce Website page. Written out here so the menu does not ship the page copy to the browser; navigation.test.ts checks the addresses against content/services.ts. */
export const SERVICES_NAV: readonly ServiceNavLink[] = [
  { id: "website", label: "Business Website", href: "/services/business-website" },
  { id: "ecommerce", label: ECOMMERCE_LABEL, href: ECOMMERCE_PATH },
  { id: "social", label: PLANS.social.name, href: "/services/social-media-management" },
  { id: "ads", label: PLANS.ads.name, href: "/services/paid-ads-management" },
];

export const PRIMARY_NAV: readonly NavLink[] = [
  { label: "Pricing", href: "/pricing" },
  { label: "FAQ", href: "/faq" },
  { label: "Our work", href: "/#work" },
  { label: "Blog", href: "/blog" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

// Mock footer order.
export const FOOTER_NAV: readonly NavLink[] = [
  { label: "Home", href: "/" },
  { label: "Pricing", href: "/pricing" },
  { label: "Our work", href: "/#work" },
  { label: "Blog", href: "/blog" },
  { label: "FAQ", href: "/faq" },
  { label: "About us", href: "/about" },
  { label: "Contact us", href: "/contact" },
];

export const COOKIE_SETTINGS_HREF = "/privacy#cookies";
export const COOKIE_SETTINGS_LABEL = "Cookie settings";

export const LEGAL_NAV: readonly NavLink[] = [
  { label: "Privacy policy", href: "/privacy" },
  { label: "Terms and conditions", href: "/terms" },
  { label: "Refund and cancellation", href: "/refund" },
  { label: "Shipping and delivery", href: "/shipping" },
  // Only when a tag needs consent. Without JavaScript it opens the policy's Cookies section; ConsentBanner intercepts it.
  ...(TOOLS.length > 0 ? [{ label: COOKIE_SETTINGS_LABEL, href: COOKIE_SETTINGS_HREF }] : []),
];

export const PRIMARY_CTA: NavLink = { label: "Start my plan", href: signupHref(DEFAULT_BASKET, false) };

/** The nav and menu link for returning customers. It goes to the app's sign-in with no plan chosen. */
export const LOGIN_LINK: NavLink = { label: "Log in", href: loginHref() };

export const PRICING_CTA: NavLink = { label: "View pricing", href: "/pricing" };
