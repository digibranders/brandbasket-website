@AGENTS.md

# brandbasket-website

Marketing site for Brandbasket (brandbasket.in), a brand of Digibranders Private Limited. Plan of action and phase plans: `../docs/plans/`. Visual reference: `docs/design/mock.html`.

Stack: Next.js 16 App Router, React 19, TypeScript strict, Tailwind CSS v4, Vitest, OGL for the 3D basket. npm, Node 20 or newer. Dev server: `npm run dev` on port 3130.

## Rules
- Work on `development` and push there freely: it does not deploy. `main` is production: it changes only through a PR from `development` to `main`, and merging that PR deploys production on Vercel. Never push to `main` directly, and open the release PR only when the owner asks for a release.
- Prices live in `lib/pricing.ts` only. Business facts live in `lib/site-config.ts` only. Copy lives in `content/`.
- Pages are Server Components. Client islands only for the basket, plan switches, showcase, menu and theme.
- No em or en dashes anywhere (`lib/copy-check.test.ts` fails the build).
- Every page sets metadata through `pageMetadata()` and any FAQ through `faqJsonLd()`. No title, description or share image text carries a price or a discount (`lib/seo/routes.test.ts` checks it); the owner wants shared links without amounts.
- The site is noindex until launch. Turning indexing on is a launch step: set SITE_INDEXING=on in Vercel production only after the owner approves, then submit the sitemap in Search Console.
- The site is light only. Tokens are in `app/globals.css`. Use the tokens, never raw colours.

## Landing pages for ads
- `app/[currency]/` holds two route groups: `(site)` is the whole site with its navigation, closing band, footer, chat and basket; `(landing)` has only a logo, a way to call and the legal links. Pages for ad traffic go in `(landing)`. `/website-landing-page` is the first one: mock `../docs/design/ads-landing-mock.html`, copy in `content/start.ts`, parts in `components/start/`.
- `/website-landing-page` is noindex (`ROUTES.start`), never in the sitemap, and its form posts to `app/api/start/route.ts`: the lead goes to the platform's `/api/leads` (`forwardStart`), then a paying visitor is sent to the app's sign-up with `?start=<token>`. The token (`lib/start-token.ts`, AES-GCM under `LEADS_API_TOKEN`, one hour) seals name, email and mobile so the address holds no readable personal data. brandbasket-platform keeps an identical copy of that file; change both together.
- Every button on the page that goes to the form says `START_PAY_LABEL`. Campaign parameters (`utm_*`, `gclid`, `fbclid`) are kept in the lead's message so the team can tell which ad it came from.

## Currency (rupees or dollars)
- Every page is built twice, under `app/[currency]/` (`/inr` and `/usd`). `proxy.ts` serves the right copy at the plain address: the footer switch (cookie `bb_currency`, set by a `?currency=` link) first, then `x-vercel-ip-country` (India or unknown is rupees, anything else dollars), and search engines and other bots always get rupees. `/inr/...` and `/usd/...` redirect to the plain address.
- `lib/currency.ts` holds the currency helpers and `formatMoney`; prices, extras and ad money for both currencies are in `lib/pricing.ts`. Every total takes a `currency`. Client components read it with `useCurrency()`, server components get it from the page `params` (`currencyParam`).
- Dollar pages never print GST, tax or "incl."; `e2e/currency.spec.ts` checks it. The legal pages and llms.txt stay in rupees with GST. Read the path with `usePagePath()`, never `usePathname()`: a prebuilt page is rendered at `/inr/...` on the server.

## The blog
- Content comes from the CMS (`../brandbasket-cms`, plan `../docs/plans/22-cms.md`). Blog pages are Server Components that read `lib/cms/` (`client.ts` sends the bearer token, caches under the tag `blog` for an hour, retries 5xx, checks the JSON with Zod, and throws on failure) and render per request, so a build never needs the CMS.
- The CMS purges the cache through `POST /api/revalidate` (bearer `REVALIDATE_SECRET`, the tag `blog` only). Settings: `CMS_URL`, `CMS_SITE_TOKEN`, `REVALIDATE_SECRET`, optional `BLOG_MEDIA_ORIGIN` (see `.env.example`).
- `lib/cms/schema.ts` is a copy of the CMS's `lib/site/schema.ts`, and `e2e/fixtures/cms/` is a copy of its `test/site-contract/`. When the CMS changes a response, copy both over; `lib/cms/schema.test.ts` fails if they drift.
- `e2e/cms-fixture-server.mjs` stands in for the CMS in Playwright and CI, serving those fixtures.
- Blog words that are not the CMS's live in `content/blog.ts`; new copy goes to the owner first.

## Campaign links and offers (plan 67)
- The platform owns campaigns, their codes and their discounts (plan `../docs/plans/67-marketing-campaigns.md`, contract in section 3.6). The site never holds an amount of its own for an offer: the ecommerce build and monthly prices stay in `lib/pricing.ts`, and a campaign only supplies the discounts (`CampaignTerms`) taken off the build in the visitor's currency.
- `lib/campaign.ts` reads `GET {PLATFORM_LEADS_URL}/api/campaigns/{code}` and `/default` from the server with `LEADS_API_TOKEN`. It remembers an answer in memory for at most 60 seconds (never the shared data cache, which would serve a paused campaign's discount once more after a quiet spell), remembers an unknown code for a shorter time, and returns null on any failure (no settings, timeout, 401, 5xx, a body that fails the Zod schema). Null always means the standard price. No discount is ever invented when the platform does not answer, and a paused or ended campaign, or one past its last day in India (`endsOn`), shows the standard price but keeps its code.
- `lib/campaign-code.ts` is a copy of the platform's `packages/shared/src/lib/marketing-code.ts` (the code alphabet and pattern). Change both together; `lib/campaign-code.test.ts` compares them when the sibling repo is beside this one.
- `/o/CODE` (`app/o/[code]/route.ts`) is the short link on QR codes and print. It answers 307 to `/ecommerce-store-offer?c=CODE` with `utm_*` tags for the campaign's type (`lib/campaign-redirect.ts`), plus `s=q` when the link carried it, and to the plain page when the code is unknown. It sends `no-store` and `X-Robots-Tag: noindex`. `proxy.ts` leaves `o/` out of its matcher (no currency rewrite) and `robots.txt` disallows `/o/`.
- Codes are 4 characters for new campaigns, and the 6 character ones made earlier stay valid (pattern `{4,6}`). A campaign's `destination` picks the page `/o/CODE` opens (`DESTINATION_PATHS` in `lib/campaign-redirect.ts`, a copy of the console's list; an unknown value is the offer page). Only the offer page shows a discount and counts its own visit; for the other pages the short link counts the visit, and `ConversionTracking` adds ` Ref CODE` to any `wa.me` link on a page whose address carries `?c=` (`whatsAppHrefWithRef`). The code is lost when a visitor moves to another page of the site.
- A campaign can open a WhatsApp chat instead of the offer page (`destination: "whatsapp"` in the platform answer; a missing or unknown value is the offer page). Then `/o/CODE` redirects 307 straight to `wa.me/...?text=` with the platform's wording, the discount when the campaign is live and the visitor's country (`x-vercel-ip-country`) has one, and ` Ref CODE` at the end (`campaignWhatsAppUrl` in `lib/campaign-redirect.ts`). No page is shown, so the route counts the scan itself (`visit` or `qr_visit`) with the same bot and prefetch rules; there is no `whatsapp_click` for these.
- Visits are counted from the server with `after()`, with no cookie and no script: `visit`, or `qr_visit` for `s=q`. Bots (`lib/bots.ts`) and prefetches are skipped (`isCountableVisit` in `lib/campaign-events.ts`). Clicks ("See my price", WhatsApp, the booking button) are counted by the click listener in `components/analytics/ConversionTracking.tsx` through `POST /api/campaign-event`, only on a page that carries a code, because the browser cannot hold the token.
- The `campaign` field: the contact and Get started forms, and the booking, send the code from the page address (`?c=`) when it is valid. `lib/platform-leads.ts` forwards it on `/api/leads`, and a booking also sends a `campaign_booking` lead after the reply. A failed copy is logged and never shown to the visitor.
- The WhatsApp wording (the opener and the one with a discount) comes from the platform with the campaign and always ends ` Ref CODE`. `content/ecommerce-campaign.ts` keeps a fallback for when the platform is down; it names no amount.
- Release step: the default campaign must exist in the console before the website release, or a visit with no code shows the standard price.
- E2E: `e2e/platform-fixture-server.mjs` stands in for the platform in Playwright and CI (like the CMS stand-in), started by `playwright.config.ts` with `PLATFORM_LEADS_URL` and `LEADS_API_TOKEN` pointing at it. It serves the campaigns in `e2e/campaign-codes.mjs`, records every event and lead the site sends, and shows them at `/__test/records`. `e2e/campaign.spec.ts` uses it.

## Before calling a change done
`npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
