// content/share-images.ts
// Words on the homepage and Social Media share cards (lib/og/share-image.tsx). No amounts: shared links carry none (CLAUDE.md).
import type { PlatformsCopy, ServicesCopy, StoreOfferCopy } from "@/lib/og/share-image";

/** The homepage card (served at /share/home): three tiles, one per service. */
export const HOME_SHARE_IMAGE: ServicesCopy = {
  lead: "Your entire digital presence.",
  tiles: ["Web", "Social", "Ads"],
  line: "Managed with AI.",
  lineAccent: "Website, social media and paid ads.",
};

/** The Social Media page card (served at /share/social): one tile per platform the plan posts to. */
export const SOCIAL_SHARE_IMAGE: PlatformsCopy = {
  lead: "One price. Four platforms.",
  platforms: [
    { letter: "I", name: "Instagram" },
    { letter: "F", name: "Facebook" },
    { letter: "L", name: "LinkedIn" },
    { letter: "G", name: "Google" },
  ],
};

/** The Ecommerce Website service page card (served at /share/ecommerce): three wide split-flap tiles. */
export const ECOMMERCE_SHARE_IMAGE: ServicesCopy = {
  lead: "Your products. Your own store.",
  tiles: ["Shop", "Pay", "Ship"],
  line: "Storefront, checkout and care.",
  lineAccent: "Built for your brand.",
};

/** The Ecommerce campaign landing page card (served at /share/ecommerce-offer): storefront + OPEN split-flap + order tag. */
export const ECOMMERCE_OFFER_SHARE_IMAGE: StoreOfferCopy = {
  lead: "Open your own online store.",
  signWord: "OPEN",
  signSub: "24/7 ONLINE ORDERS",
  storeLabel: "YOUR STOREFRONT",
  orderTitle: "Order ready to ship",
  orderSub: "UPI · Card · Handover included",
  line: "Built for your brand.",
  lineAccent: "Ready to take orders.",
};
