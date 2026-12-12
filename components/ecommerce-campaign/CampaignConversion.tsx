"use client";

import { Check } from "@phosphor-icons/react";
import dynamic from "next/dynamic";
import { createContext, type ReactElement, type ReactNode, useContext, useState } from "react";
import { useCurrency } from "@/components/currency/CurrencyProvider";
import { Arrow, pillClasses } from "@/components/ui/ArrowButton";
import { OfferLine } from "@/components/ui/OfferLine";
import { SectionHead } from "@/components/ui/SectionHead";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import { campaignWhatsAppMessage, type CampaignWhatsAppTemplates, ECOMMERCE_CAMPAIGN_PATH, type CampaignSource } from "@/content/ecommerce-campaign";
import { trackAttrs } from "@/lib/analytics";
import { type Currency, formatMoney } from "@/lib/currency";
import { type CampaignTerms, ecommerceCampaignPrice, hasTestimonialOffer, planPrice } from "@/lib/pricing";

const BookingCalendar = dynamic(() => import("./BookingCalendar"), { loading: () => <p role="status">Opening the calendar…</p> });

interface Choice {
  readonly optedIn: boolean;
  readonly select: (selected: boolean) => void;
  /** The campaign's discounts for the visitor's currency, or null for the standard price. */
  readonly terms: CampaignTerms | null;
  /** The campaign code (kept even when the campaign is paused or ended), or null. */
  readonly code: string | null;
  readonly source: CampaignSource | null;
  /** The first WhatsApp message for the current choice. */
  readonly message: string;
}

interface ChoiceProps {
  readonly terms: CampaignTerms | null;
  readonly code: string | null;
  readonly source: CampaignSource | null;
  readonly templates: CampaignWhatsAppTemplates | null;
  readonly children: ReactNode;
}

const CampaignChoiceContext = createContext<Choice | null>(null);

export function CampaignChoice({ terms, code, source, templates, children }: ChoiceProps): ReactElement {
  const [chosen, select] = useState(false);
  const currency = useCurrency();
  const optedIn = chosen && hasTestimonialOffer(currency, terms);
  const discount = ecommerceCampaignPrice(currency, false, terms).campaignDiscount;
  const message = campaignWhatsAppMessage({ source, code, templates, discount: discount > 0 ? discount : null, currency, optedIn });
  return (
    <CampaignChoiceContext.Provider value={{ optedIn, select, terms, code, source, message }}>
      <div className="store-campaign" data-campaign-code={code ?? undefined}>{children}</div>
    </CampaignChoiceContext.Provider>
  );
}

function useCampaignChoice(): Choice {
  const choice = useContext(CampaignChoiceContext);
  if (choice === null) throw new Error("Campaign pricing must be inside CampaignChoice");
  return choice;
}

export function CampaignHeroPrices({ currency }: { readonly currency: Currency }): ReactElement {
  const { optedIn, terms } = useCampaignChoice();
  const price = ecommerceCampaignPrice(currency, optedIn, terms);
  const build = formatMoney(price.build, currency);
  const maintenance = formatMoney(price.maintenance, currency);
  return (
    <OfferLine currency={currency} offer={{
      ariaLabel: `${build} to build your store and ${maintenance} a month for maintenance${currency === "INR" ? ", GST included" : ""}`,
      build: { price: build, label: "to build your online store", ...(price.campaignDiscount > 0 ? { was: formatMoney(price.list, currency) } : {}) },
      run: { price: maintenance, unit: "/month", label: currency === "INR" ? "to keep it running, incl. GST" : "to keep it running" },
    }} />
  );
}

export function CampaignWhatsApp({ location, tone = "default", prominent = false }: { readonly location: string; readonly tone?: "default" | "inverse"; readonly prominent?: boolean }): ReactElement {
  const { message } = useCampaignChoice();
  return <WhatsAppButton location={location} tone={tone} message={message} prominent={prominent} />;
}

interface Props {
  readonly currency: Currency;
  readonly hostedUrl: string | null;
  readonly calendarEnabled: boolean;
}

export function CampaignConversion({ currency, hostedUrl, calendarEnabled }: Props): ReactElement {
  const { optedIn, select, terms, code, source, message } = useCampaignChoice();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const price = ecommerceCampaignPrice(currency, optedIn, terms);
  const money = (value: number): string => formatMoney(value, currency);
  const indiaQuery = new URLSearchParams({ currency: "INR", ...(source === null ? {} : { source }), ...(code === null ? {} : { c: code }) });
  const fallback = hostedUrl === null ? null : hostedBookingLink(hostedUrl, source);

  const standardMonthly = planPrice("website", currency, "ecommerce");
  const optedInPrice = ecommerceCampaignPrice(currency, true, terms);
  const hasBuildTestimonial = optedInPrice.testimonialDiscount > 0;
  const hasMonthlyTestimonial = optedInPrice.maintenance !== standardMonthly;
  const monthlySaving = optedIn && hasMonthlyTestimonial ? standardMonthly - price.maintenance : 0;
  const showTestimonialOffer = hasTestimonialOffer(currency, terms);
  const toggleTitle =
    hasBuildTestimonial && hasMonthlyTestimonial
      ? `Save an extra ${money(optedInPrice.testimonialDiscount)} on the build and pay ${money(optedInPrice.maintenance)}/month for maintenance`
      : hasBuildTestimonial
        ? `Save an extra ${money(optedInPrice.testimonialDiscount)} on the build`
        : `Pay ${money(optedInPrice.maintenance)}/month for maintenance`;

  return (
    <section className="store-campaign-offer" id="store-campaign-pricing" aria-labelledby="store-campaign-price">
      <div className="in-wrap store-campaign-offer-wrap">
        <div className="store-campaign-offer-card">
          <div className="store-campaign-offer-head">
            <div className="store-campaign-offer-head-copy">
              <SectionHead id="store-campaign-price" className="mb-0" title={<>Your <span className="pivot">store price.</span></>} />
              <p>A one-time price for the build. A separate monthly plan keeps the store hosted, maintained and supported.</p>
            </div>
            {currency === "USD" && price.campaignDiscount === 0 && !hasMonthlyTestimonial && (
              <a className="store-campaign-link" href={`${ECOMMERCE_CAMPAIGN_PATH}?${indiaQuery}#store-campaign-pricing`}>See the India offer in rupees</a>
            )}
          </div>

          <div className="store-campaign-price-sheet">
            {(price.campaignDiscount > 0 || monthlySaving > 0) && (
              <ul className="store-campaign-badges" aria-label="Discounts on the build">
                {price.campaignDiscount > 0 && <li>{money(price.campaignDiscount)} Campaign Discount</li>}
                {price.testimonialDiscount > 0 && <li>{money(price.testimonialDiscount)} Testimonial Discount</li>}
                {monthlySaving > 0 && <li>{money(monthlySaving)}/mo Maintenance Discount</li>}
              </ul>
            )}

            <div className="store-campaign-breakdown" aria-live="polite" aria-atomic="true">
              <div className="store-campaign-plan-card" data-applied={optedIn ? "true" : undefined}>
                <div className="store-campaign-plan-top">
                  <span className="store-campaign-plan-label">1 · One-time store build</span>
                </div>
                <p className="store-campaign-plan-price">
                  {price.campaignDiscount > 0 && (
                    <s className="num">
                      <span className="sr-only">Was </span>
                      {money(price.list)}
                    </s>
                  )}
                  <b className="num store-campaign-build-amount">{money(price.build)}</b>
                  <span>to build your online store</span>
                </p>
                <div className="store-campaign-perks">
                  <p><Check aria-hidden="true" weight="bold" className="size-4 shrink-0" /> Custom storefront and domain setup</p>
                  <p><Check aria-hidden="true" weight="bold" className="size-4 shrink-0" /> Checkout, payments and delivery setup</p>
                  <p><Check aria-hidden="true" weight="bold" className="size-4 shrink-0" /> Admin dashboard and launch handover</p>
                </div>
              </div>

              <div className="store-campaign-plan-card" data-applied={optedIn && hasMonthlyTestimonial ? "true" : undefined}>
                <div className="store-campaign-plan-top">
                  <span className="store-campaign-plan-label">2 · Monthly care and hosting</span>
                </div>
                <p className="store-campaign-plan-price">
                  <b className="num">{money(price.maintenance)}</b>
                  <span className="store-campaign-plan-unit">/month</span>
                  <span>{currency === "INR" ? "to keep it running, incl. GST" : "to keep it running"}</span>
                </p>
                <div className="store-campaign-perks">
                  <p><Check aria-hidden="true" weight="bold" className="size-4 shrink-0" /> Managed cloud hosting, SSL and backups</p>
                  <p><Check aria-hidden="true" weight="bold" className="size-4 shrink-0" /> Ongoing maintenance and security updates</p>
                  <p><Check aria-hidden="true" weight="bold" className="size-4 shrink-0" /> Technical support after launch</p>
                </div>
              </div>
            </div>

            {showTestimonialOffer && (
              <label className="store-campaign-toggle">
                <input type="checkbox" checked={optedIn} onChange={(event) => select(event.target.checked)} />
                <span>
                  <span className="store-campaign-toggle-head">
                    <strong>{toggleTitle}</strong>
                    <span className="store-campaign-toggle-pill">
                      {optedIn ? `Applied: ${money(price.build)} build` : `Drops build to ${money(optedInPrice.build)}`}
                    </span>
                  </span>
                  <span className="store-campaign-toggle-sub">I’m willing to share an honest video testimonial after I’ve used my live store.</span>
                </span>
              </label>
            )}

            <div className="store-campaign-offer-cta">
              <div className="store-campaign-offer-cta-copy">
                <p className="store-campaign-offer-cta-status">
                  <span className="store-campaign-live-dot" aria-hidden="true" />
                  <span>{!calendarEnabled && fallback === null ? "Message us on WhatsApp to arrange a planning call." : "Chat on WhatsApp or book a planning call."}</span>
                </p>
              </div>
              <div className="store-campaign-offer-cta-actions">
                <CampaignWhatsApp location="ecommerce_campaign_price" prominent />
                {calendarEnabled ? (
                  <a href="#store-campaign-booking" aria-controls="store-campaign-booking" aria-expanded={calendarOpen} onClick={() => setCalendarOpen(true)} className={pillClasses("md", "action")} {...trackAttrs("cta_click", "ecommerce_campaign_booking")}>
                    Book a store planning call <Arrow size="md" />
                  </a>
                ) : fallback ? (
                  <a href={fallback} target="_blank" rel="noopener noreferrer" className={pillClasses("md", "action")} {...trackAttrs("cta_click", "ecommerce_campaign_booking")}>
                    Book a store planning call <Arrow size="md" />
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {calendarEnabled && (
          <div id="store-campaign-booking" className="store-campaign-calendar" hidden={!calendarOpen}>
            {calendarOpen && <BookingCalendar source={source} campaign={code} testimonialOptIn={optedIn} message={message} fallback={fallback} />}
          </div>
        )}
      </div>
    </section>
  );
}

function hostedBookingLink(href: string, source: CampaignSource | null): string {
  const url = new URL(href);
  url.searchParams.set("utm_campaign", "ecommerce-store");
  if (source !== null) url.searchParams.set("utm_source", source);
  return url.href;
}
