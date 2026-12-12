import { ShieldCheck, Storefront } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { after } from "next/server";
import type { ReactElement } from "react";
import { JsonLd } from "@/components/JsonLd";
import { CampaignChoice, CampaignConversion, CampaignHeroPrices, CampaignWhatsApp } from "@/components/ecommerce-campaign/CampaignConversion";
import { Promises } from "@/components/home/Promises";
import { Responsibility } from "@/components/home/Responsibility";
import { Panel } from "@/components/home/WhatYouGet";
import { Reveal } from "@/components/motion/Reveal";
import { EcommerceClosing, EcommerceDashboard, EcommerceLaunch, EcommerceLedger, EcommerceLimits, EcommerceModules } from "@/components/services/EcommerceSections";
import { EcommerceStorePreview } from "@/components/services/EcommerceStorePreview";
import { Band } from "@/components/ui/Band";
import { Faq } from "@/components/ui/Faq";
import { SectionHead } from "@/components/ui/SectionHead";
import { TwoTierHead } from "@/components/ui/TwoTierHead";
import { CAMPAIGN_FAQ, CAMPAIGN_STEPS, campaignSource, ECOMMERCE_CAMPAIGN_PATH } from "@/content/ecommerce-campaign";
import { ECOMMERCE_PRICE, ECOMMERCE_SCOPE } from "@/content/ecommerce";
import { trackAttrs } from "@/lib/analytics";
import { campaignOffer, getCampaign, getDefaultCampaign } from "@/lib/campaign";
import { normaliseCode } from "@/lib/campaign-code";
import { isCountableVisit, sendCampaignEvent, visitEvent } from "@/lib/campaign-events";
import { currencyParam } from "@/lib/currency";
import { hasTestimonialOffer } from "@/lib/pricing";
import { faqJsonLd } from "@/lib/seo/jsonld";
import { ECOMMERCE_OFFER_SHARE_IMAGE_META, pageMetadata } from "@/lib/seo/metadata";
import { campaignCalendarConfig } from "@/lib/server-ecommerce-calendar";
import "./campaign.css";

export const metadata: Metadata = pageMetadata(
  {
    path: ECOMMERCE_CAMPAIGN_PATH,
    title: "Managed Ecommerce Store | BrandBasket",
    description: "Explore BrandBasket's managed ecommerce store, from storefront and checkout to launch and ongoing support.",
    noindex: true,
  },
  { image: ECOMMERCE_OFFER_SHARE_IMAGE_META },
);

interface PageProps {
  readonly params: Promise<{ readonly currency: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function EcommerceCampaignPage({ params, searchParams }: PageProps): Promise<ReactElement> {
  const [currency, query] = await Promise.all([currencyParam(params), searchParams]);
  const source = campaignSource(query.source, query.utm_source);
  const urlCode = typeof query.c === "string" ? normaliseCode(query.c) : null;
  const campaign = await (urlCode === null ? getDefaultCampaign() : getCampaign(urlCode));
  // Counted after the reply, from the server: no cookie and no script. The headers are read now because they are gone once `after` runs.
  const requestHeaders = await headers();
  if (campaign !== null && isCountableVisit(requestHeaders)) after(() => sendCampaignEvent(campaign.code, visitEvent(query.s), { headers: requestHeaders }));
  const { terms, code, templates } = campaignOffer(campaign, urlCode, currency);
  const { eventTypeId, hostedUrl } = campaignCalendarConfig();
  const merchantResponsibilities = ECOMMERCE_SCOPE.maintenance[2];
  const faq = hasTestimonialOffer(currency, terms) ? CAMPAIGN_FAQ : CAMPAIGN_FAQ.filter(({ q }) => q !== "When do I record the testimonial?");

  return (
    <CampaignChoice terms={terms} code={code} source={source} templates={templates}>
      <section className="ecommerce-hero store-campaign-hero" aria-labelledby="store-campaign-title">
        <div className="in-wrap ecommerce-hero-stack">
          <div className="ecommerce-hero-grid ecommerce-hero-grid-shop">
            <div className="ecommerce-hero-copy">
              <h1 id="store-campaign-title">Open your own <em>online store.</em></h1>
              <p>BrandBasket builds your storefront, sets up checkout and delivery, and keeps your store running after launch.</p>
              <CampaignHeroPrices currency={currency} />
              <div className="store-campaign-hero-actions">
                <div className="store-campaign-hero-cta">
                  <CampaignWhatsApp location="ecommerce_campaign_hero" prominent />
                  <a href="#store-campaign-pricing" className="store-campaign-price-jump" {...trackAttrs("cta_click", "ecommerce_campaign_hero")}>
                    See full price breakdown
                  </a>
                </div>
                <p className="store-campaign-hero-note">
                  <span className="store-campaign-live-dot" aria-hidden="true" />
                  <span>Message us on WhatsApp to arrange a planning call. We reply within one working day.</span>
                </p>
              </div>
            </div>
            <EcommerceStorePreview />
          </div>
          <EcommerceLedger />
        </div>
      </section>

      <CampaignConversion currency={currency} hostedUrl={hostedUrl} calendarEnabled={eventTypeId !== null} />

      <EcommerceModules />

      <EcommerceDashboard />

      <Responsibility />

      <Band tone="glow" className="py-[clamp(56px,7vw,96px)]">
        <section aria-labelledby="store-campaign-scope" className="in-wrap">
          <Reveal><TwoTierHead id="store-campaign-scope" small={ECOMMERCE_PRICE.small} large="What’s included." tier="step" className="mb-[clamp(24px,3vw,36px)]" /></Reveal>
          <Reveal>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-5 min-[900px]:grid-cols-2 min-[900px]:gap-6">
              <Panel panel={{ title: "Build and handover", pill: ECOMMERCE_PRICE.buildPill, items: ECOMMERCE_PRICE.build }} mark={Storefront} />
              <Panel panel={{ title: "Monthly care", pill: ECOMMERCE_PRICE.runPill[currency], items: ECOMMERCE_PRICE.run }} mark={ShieldCheck} warm />
            </div>
            <p className="mt-5 max-w-[67ch] text-ink-2">{merchantResponsibilities}.</p>
          </Reveal>
        </section>
      </Band>

      <EcommerceLaunch steps={CAMPAIGN_STEPS} />

      <Promises />

      <EcommerceLimits />

      <section className="in-wrap store-campaign-block store-campaign-faq" aria-labelledby="store-campaign-questions">
        <div className="min-[960px]:sticky min-[960px]:top-28 min-[960px]:self-start">
          <SectionHead id="store-campaign-questions" className="mb-0" title={<>Before you <span className="pivot">get started.</span></>} />
        </div>
        <Faq items={faq} id="store-campaign-faq-items" />
      </section>

      <EcommerceClosing id="store-campaign-close" title="Let’s talk about your store.">
        <CampaignWhatsApp location="ecommerce_campaign_footer" tone="inverse" prominent />
        <a href="#store-campaign-pricing" className="store-campaign-footer-jump" {...trackAttrs("cta_click", "ecommerce_campaign_footer")}>
          {eventTypeId !== null || hostedUrl !== null ? "View my offer and book" : "View my offer"}
        </a>
      </EcommerceClosing>
      <JsonLd data={faqJsonLd(faq)} />
    </CampaignChoice>
  );
}
