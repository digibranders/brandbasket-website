import type { Currency } from "@/lib/currency";
import type { IncludedItem, Step } from "./home";
import { HOSTED_SERVICE } from "./legal/cancellation";
import type { FaqItem } from "./types";

export const ECOMMERCE_PATH = "/services/ecommerce-website";
export const ECOMMERCE_LABEL = "Ecommerce Website";
/** The line under the Business Website page's list of pages that points sellers to this page (owner, 2026-12-05). */
export const ECOMMERCE_CROSS_LINK = { lead: "Selling online?", label: `See ${ECOMMERCE_LABEL}`, href: ECOMMERCE_PATH } as const;
export const ECOMMERCE_TITLE = "Ecommerce Website Design | BrandBasket";
export const ECOMMERCE_DESCRIPTION = "Get an ecommerce website built and managed by BrandBasket. Explore store design, product catalog setup, checkout, shipping and ongoing maintenance.";

export const ECOMMERCE_HERO = {
  headline: "Your products.",
  accent: "Your own store.",
  body: "We build your online store, set up checkout and shipping, and keep it running after launch.",
  cta: "Start my Ecommerce Store",
} as const;

export interface StoreModule {
  readonly name: string;
  readonly detail: string;
  /** What a dollar page says instead: those pages never mention GST, tax or India-only payment methods. */
  readonly nameUsd?: string;
  readonly detailUsd?: string;
}

export interface StoreModuleGroup {
  readonly id: string;
  readonly name: string;
  /** The group's headline, in the brochure's bold half and light half. */
  readonly title: string;
  readonly accent: string;
  readonly lede?: string;
  readonly modules: readonly StoreModule[];
}

/** The modules of a store build, word for word from the brochure (Brandbasket-Ecommerce-Store.pdf, pages 3 to 7). The brochure's Marketing and sales group is left out (owner, 2026-11-30); only Abandoned Cart Recovery stays, under Payments and delivery. Modules the brochure listed twice from two sides (payment gateway, coupons, returns, roles) are merged into one (owner, 2026-11-30). */
export const ECOMMERCE_MODULE_GROUPS: readonly StoreModuleGroup[] = [
  {
    id: "storefront", name: "Storefront", title: "What your", accent: "customers see.", lede: "The storefront, page by page.",
    modules: [
      { name: "Product Categories", detail: "Main categories, subcategories, category filters" },
      { name: "Product Listing Page", detail: "Product grid, sorting, filters, pagination" },
      { name: "Product Details Page", detail: "Images, videos, description, price, variants, stock" },
      { name: "Product Search", detail: "Search suggestions, autocomplete, keyword search" },
      { name: "Shopping Cart", detail: "Add/remove products, quantity updates, price summary" },
      { name: "Wishlist", detail: "Save favourite products" },
      { name: "Customer Registration", detail: "Sign-up, login, social login" },
      { name: "Customer Account", detail: "Profile, addresses, account settings" },
      { name: "Checkout", detail: "Shipping address, billing details, order summary" },
      { name: "Order Confirmation", detail: "Order ID, payment status, order summary" },
      { name: "Order Tracking", detail: "Shipment status and delivery tracking" },
      { name: "Customer Reviews & Ratings", detail: "Product ratings, reviews, images" },
      { name: "Product Recommendations", detail: "Related products, frequently bought together" },
    ],
  },
  {
    id: "admin", name: "Admin panel", title: "What you", accent: "run it with.", lede: "The admin panel is the backend from which the business manages its e-commerce operations.",
    modules: [
      { name: "Dashboard", detail: "Sales, orders, revenue, customers, performance" },
      { name: "Product Management", detail: "Add, edit, delete and manage products" },
      { name: "Category Management", detail: "Create and manage categories" },
      { name: "Inventory Management", detail: "Stock levels, SKU, low-stock alerts" },
      { name: "Order Management", detail: "View, process, cancel and update orders" },
      { name: "Customer Management", detail: "Customer profiles, order history" },
      { name: "Payment Management", detail: "Payment status, refunds, transactions" },
      { name: "Shipping Management", detail: "Shipping partners and charges" },
      { name: "Coupon Management", detail: "Create discounts and promotional codes" },
      { name: "Review Management", detail: "Approve, reject and moderate reviews" },
      { name: "Banner Management", detail: "Manage homepage banners and promotions" },
      { name: "Content Management", detail: "Manage pages, blogs and website content" },
      { name: "Tax Management", detail: "GST configuration and tax calculations", nameUsd: "Regional Rates", detailUsd: "Rates and calculations for where you sell" },
      { name: "Reports & Analytics", detail: "Sales, orders, revenue and product reports" },
      { name: "User & Role Management", detail: "Admin users and access permissions" },
    ],
  },
  {
    id: "payments", name: "Payments and delivery", title: "Getting paid.", accent: "Getting delivered.", lede: "These modules ensure smooth transaction processing and delivery.",
    modules: [
      { name: "Payment Gateway Integration", detail: "UPI, cards, net banking, wallets and COD, through Razorpay, Cashfree, PayU or Stripe", detailUsd: "Cards, wallets and local payment methods, through Stripe or your provider" },
      { name: "Shipping Integration", detail: "Shiprocket, Delhivery, Blue Dart" },
      { name: "Automated Order Notifications", detail: "Email, SMS and WhatsApp" },
      { name: "Abandoned Cart Recovery", detail: "Automated cart reminders" },
      { name: "Invoice Generation", detail: "Automatic GST invoices", detailUsd: "Automatic invoices" },
      { name: "Shipping Label Generation", detail: "Courier labels and AWB numbers" },
      { name: "Order Status Automation", detail: "Processing, shipped, delivered" },
      { name: "Return & Exchange Workflow", detail: "Return requests and replacement tracking" },
      { name: "Refund Processing", detail: "Automated or manual refunds" },
    ],
  },
  {
    id: "security", name: "Security and technical", title: "Safe, fast", accent: "and backed up.",
    modules: [
      { name: "SSL Certificate", detail: "HTTPS security" },
      { name: "Authentication", detail: "Secure login and password management" },
      { name: "OTP Verification", detail: "Mobile/email verification" },
      { name: "Spam Protection", detail: "CAPTCHA and bot protection" },
      { name: "Backup Management", detail: "Automated database and file backups" },
      { name: "Performance Optimization", detail: "Caching, CDN, image optimization" },
      { name: "Error Monitoring", detail: "Website errors and uptime monitoring" },
      { name: "Privacy & Cookie Management", detail: "Cookie consent and privacy controls" },
      { name: "Data Protection", detail: "Secure storage and access controls" },
    ],
  },
];

/** The address a link uses to open one group of modules: the hero's count strip links to `#modules-<id>`. */
export const MODULE_HASH_PREFIX = "#modules-";

export const ECOMMERCE_MODULE_COUNT = ECOMMERCE_MODULE_GROUPS.reduce((total, group) => total + group.modules.length, 0);

/** A module's name and detail as the page for this currency prints them. */
export function moduleCopy(module: StoreModule, currency: Currency): { readonly name: string; readonly detail: string } {
  if (currency !== "USD") return { name: module.name, detail: module.detail };
  return { name: module.nameUsd ?? module.name, detail: module.detailUsd ?? module.detail };
}

export const ECOMMERCE_INCLUDES = {
  small: "A complete store is a lot of work.",
  heading: "Here is what goes into it.",
  /** Under the open group's big count. */
  unit: "modules",
  lede: `${ECOMMERCE_MODULE_COUNT} modules. Each one is planned, built, connected and tested before your store opens.`,
} as const;

/** The sample shop in the hero: its address bar is a field, and the shop takes the name the visitor types. */
export const ECOMMERCE_SAMPLE_STORE = {
  label: "Type your store's name",
  placeholder: "type your store's name",
  fallbackName: "Your Store",
  /** The sample address ends the way a store in that market would. */
  suffix: { INR: ".in", USD: ".com" },
  tag: "Sample store",
  open: "Now open online",
  nav: ["Shop", "Collections", "About"],
  cart: "Cart",
  banner: "/services/store-sample-banner.webp",
  products: [
    { name: "Stoneware Mug", image: "/services/store-sample-mug.webp", price: { INR: 480, USD: 12 } },
    { name: "Linen Shirt", image: "/services/store-sample-shirt.webp", price: { INR: 1950, USD: 48 } },
    { name: "Forest Honey", image: "/services/store-sample-honey.webp", price: { INR: 390, USD: 9 } },
    { name: "Leather Wallet", image: "/services/store-sample-wallet.webp", price: { INR: 1250, USD: 30 } },
  ],
} as const satisfies { readonly products: readonly { readonly name: string; readonly image: string; readonly price: Readonly<Record<Currency, number>> }[]; readonly [key: string]: unknown };

/** "What your price covers": the one-time build and the monthly care, as the two frosted panels. */
export const ECOMMERCE_PRICE = {
  small: "Build once. Care every month.",
  heading: "What your price covers.",
  buildPill: "One time",
  runPill: { INR: "Every month, GST included", USD: "Every month" },
  build: [
    { icon: "Storefront", text: "Storefront design and setup" },
    { icon: "Package", text: "Agreed catalog upload" },
    { icon: "CreditCard", text: "Payment and shipping setup" },
    { icon: "RocketLaunch", text: "Test order, domain connection and handover" },
  ],
  run: [
    { icon: "CloudCheck", text: "Hosting, backups and security updates" },
    { icon: "ShieldCheck", text: "Uptime and error monitoring" },
    { icon: "Headset", text: "Technical support after launch" },
  ],
} as const satisfies { readonly build: readonly IncludedItem[]; readonly run: readonly IncludedItem[]; readonly runPill: Readonly<Record<Currency, string>>; readonly [key: string]: unknown };

export const ECOMMERCE_LAUNCH = {
  small: "Kickoff to launch.",
  heading: "Our target is 21 days.",
  lede: "The clock starts once your catalog, brand assets and setup requirements are ready.",
} as const;

export const ECOMMERCE_LIMITS = {
  heading: "What is not included.",
  lede: "So there are no surprises.",
  items: [
    "Packing, dispatch and returns: your team manages these",
    "Payment gateway and courier fees",
    "Moving an existing store, scoped first",
    "Custom integrations, scoped first",
  ],
} as const;

export const ECOMMERCE_CLOSING = {
  title: "Ready to open your store?",
  body: (build: string, maintenance: string): string => `${build} to build your store. Then ${maintenance} a month to keep it running.`,
} as const;

export const ECOMMERCE_STEPS: readonly Step[] = [
  { when: "Kickoff", what: "Share your brand, catalog, payment and shipping requirements." },
  { when: "Preview", what: "Review the working store and test a complete order." },
  { when: "Go live", what: "Approve the store, connect your domain and learn how to run it." },
];

export const ECOMMERCE_MERCHANT_PREVIEW = {
  store: "Parcel & Paper",
  views: [
    {
      id: "orders",
      label: "Orders",
      title: "Orders to fulfil",
      detail: "Find paid orders and see what your team needs to pack.",
      columns: ["Order", "Payment", "Fulfilment"],
      rows: [
        { name: "#1042", detail: "The Celebration Set · Mint", value: "Paid", status: "To pack", tone: "attention" },
        { name: "#1041", detail: "Weekend Gift Box · Peach", value: "Paid", status: "Packed", tone: "ready" },
        { name: "#1040", detail: "The Celebration Set · Sky", value: "Paid", status: "Dispatched", tone: "neutral" },
      ],
    },
    {
      id: "products",
      label: "Products",
      title: "Your product catalog",
      detail: "Manage product details, prices and variants from your dashboard.",
      columns: ["Product", "Variants", "Visibility"],
      rows: [
        { name: "The Celebration Set", detail: "GIFT-01", value: "3", status: "Published", tone: "ready" },
        { name: "Weekend Gift Box", detail: "GIFT-02", value: "2", status: "Published", tone: "ready" },
        { name: "Thank You Card", detail: "CARD-01", value: "1", status: "Draft", tone: "neutral" },
      ],
    },
    {
      id: "stock",
      label: "Stock",
      title: "Stock by variant",
      detail: "Check available quantities and update stock as it changes.",
      columns: ["Variant", "Available", "Status"],
      rows: [
        { name: "Mint", detail: "The Celebration Set", value: "24", status: "In stock", tone: "ready" },
        { name: "Peach", detail: "The Celebration Set", value: "3", status: "In stock", tone: "ready" },
        { name: "Sky", detail: "The Celebration Set", value: "0", status: "Out of stock", tone: "attention" },
      ],
    },
  ],
} as const;

export const ECOMMERCE_ORDER_STEPS = [
  { id: "catalog", label: "Catalog", duration: 2800, title: "Set up your products", detail: "Add photos, prices, colour options and stock for the Celebration Set.", signal: "Picking from stock" },
  { id: "storefront", label: "Storefront", duration: 2150, title: "A shopper adds a gift to cart", detail: "They browse the collection and pick the mint Celebration Set.", signal: "Browsing the storefront" },
  { id: "checkout", label: "Checkout", duration: 2650, title: "The shopper completes checkout", detail: "They see delivery options, enter an address and pay through your gateway.", signal: "Processing checkout" },
  { id: "orders", label: "Orders", duration: 2200, title: "A new order reaches your dashboard", detail: "Your team sees the purchased variant, delivery details and payment status.", signal: "Order #1042" },
  { id: "packing", label: "Packing", duration: 3350, title: "Your team picks and packs the order", detail: "Check the item and colour, pack the parcel and add its shipping label.", signal: "Packing and labelling" },
  { id: "delivery", label: "Delivery", duration: 4900, title: "The parcel reaches your customer", detail: "Hand it to your courier, share tracking when supported, and get the order to your customer’s door.", signal: "On the way to the customer" },
  { id: "care", label: "Store care", duration: 1850, title: "Keep selling after launch", detail: "You manage stock and customer requests. BrandBasket looks after hosting, backups and technical upkeep.", signal: "Store health checks" },
] as const;

export const ECOMMERCE_SCOPE = {
  build: [
    "Storefront design and setup",
    "Agreed catalog upload, payment and shipping setup",
    "Test order, domain connection and handover",
  ],
  maintenance: [
    "Hosting, backups and security updates",
    "Monitoring and technical support",
    "Your team manages products, dispatch and returns",
  ],
  note: "Before work starts, we agree your product and variant counts, payment provider, shipping options and any third-party fees. Ask us what store edits are covered if you expect regular updates.",
} as const;

const ECOMMERCE_FAQ_ITEMS: readonly FaqItem[] = [
  { q: "Can I manage products myself?", a: "Yes. The store dashboard is where you update product details, prices and stock, and view incoming orders. We walk through it with you at handover." },
  { q: "How many products can you upload?", a: "We agree the initial product and variant count once we review your catalog. Larger uploads and migrations are quoted before work starts." },
  { q: "Can I accept UPI or cash on delivery?", a: "We confirm the payment methods and delivery rules for your store during kickoff. Online methods depend on your payment provider and merchant account." },
  { q: "Who takes care of shipping and returns?", a: "Your team packs and dispatches orders and handles customer returns. BrandBasket sets up the agreed store options and maintains the website." },
  { q: "What do I need to get started?", a: "Bring your brand assets, product photos and prices, and details on where you ship. We confirm the launch scope and timeline together at kickoff." },
  { q: "What happens if I move my store later?", a: `Your domain and the material you supply stay yours. ${HOSTED_SERVICE} If you already know you will need a particular data export, ask us about it before you start.` },
  { q: "Can you migrate my existing store?", a: "We can scope a migration after reviewing your catalog, store platform, data and existing URLs." },
];

/** UPI is an Indian method, so a dollar page asks about cards instead; the answer is the same for both. */
const PAYMENT_METHODS_QUESTION: Readonly<Record<Currency, string>> = { INR: "Can I accept UPI or cash on delivery?", USD: "Can I accept cards or cash on delivery?" };
const INR_PAYMENT_METHODS_QUESTION = "Can I accept UPI or cash on delivery?";

/** The store's questions, in one place for the Ecommerce page and the FAQ page. */
export function ecommerceFaqFor(currency: Currency): readonly FaqItem[] {
  return ECOMMERCE_FAQ_ITEMS.map((item) => (item.q === INR_PAYMENT_METHODS_QUESTION ? { ...item, q: PAYMENT_METHODS_QUESTION[currency] } : item));
}
