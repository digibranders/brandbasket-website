import { Check } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { JsonLd } from "@/components/JsonLd";
import { CampaignChoice, CampaignConversion, CampaignHeroPrices, CampaignWhatsApp } from "@/components/ecommerce-campaign/CampaignConversion";
import { EcommerceOrderJourney } from "@/components/services/EcommerceOrderJourney";
import { ArrowButton } from "@/components/ui/ArrowButton";
import { Band } from "@/components/ui/Band";
import { Faq } from "@/components/ui/Faq";
import { SectionHead } from "@/components/ui/SectionHead";
import { StepsList } from "@/components/ui/StepsList";
import { CAMPAIGN_FAQ, CAMPAIGN_STEPS, campaignSource, ECOMMERCE_CAMPAIGN_PATH } from "@/content/ecommerce-campaign";
import { ECOMMERCE_SCOPE } from "@/content/ecommerce";
import { currencyParam } from "@/lib/currency";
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
  const { eventTypeId, hostedUrl } = campaignCalendarConfig();
  const [hosting, support, merchantResponsibilities] = ECOMMERCE_SCOPE.maintenance;
  const faq = currency === "INR" ? CAMPAIGN_FAQ : CAMPAIGN_FAQ.filter(({ q }) => q !== "When do I record the testimonial?");

  return (
    <CampaignChoice>
      <section className="ecommerce-hero store-campaign-hero" aria-labelledby="store-campaign-title">
        <div className="in-wrap ecommerce-hero-grid">
          <div className="ecommerce-hero-copy">
            <p className="ecommerce-hero-label">Managed ecommerce</p>
            <h1 id="store-campaign-title">Open your own <em>online store.</em></h1>
            <p>BrandBasket builds your storefront, sets up checkout and delivery, and keeps your store running after launch.</p>
            <CampaignHeroPrices currency={currency} />
            <div className="cta-pair">
              <ArrowButton href="#store-campaign-pricing" location="ecommerce_campaign_hero">See my price</ArrowButton>
              <CampaignWhatsApp location="ecommerce_campaign_hero" source={source} />
            </div>
          </div>
          <EcommerceOrderJourney />
        </div>
      </section>

      <CampaignConversion currency={currency} source={source} hostedUrl={hostedUrl} calendarEnabled={eventTypeId !== null} />

      <Band tone="ink">
        <div className="in-wrap store-campaign-block store-campaign-delivery">
          <section className="store-campaign-scope" aria-labelledby="store-campaign-scope">
            <SectionHead id="store-campaign-scope" onDark className="mb-0" title={<>What’s <span className="pivot">included.</span></>} />
            <div className="store-campaign-scope-grid">
              <div>
                <h3>Build and handover</h3>
                <ul>
                  {ECOMMERCE_SCOPE.build.map((item) => <li key={item}><Check size={17} aria-hidden="true" />{item}</li>)}
                </ul>
              </div>
              <div>
                <h3>Monthly care</h3>
                <ul>
                  {[hosting, support].map((item) => <li key={item}><Check size={17} aria-hidden="true" />{item}</li>)}
                </ul>
                <p>{merchantResponsibilities}.</p>
              </div>
            </div>
          </section>
          <section className="store-campaign-launch" aria-labelledby="store-campaign-launch">
            <SectionHead id="store-campaign-launch" onDark className="mb-0" title="How your store goes live." />
            <StepsList steps={CAMPAIGN_STEPS} onDark />
          </section>
        </div>
      </Band>

      <section className="in-wrap store-campaign-block store-campaign-faq" aria-labelledby="store-campaign-questions">
        <SectionHead id="store-campaign-questions" className="mb-0" title={<>Before you <span className="pivot">get started.</span></>} />
        <Faq items={faq} id="store-campaign-faq-items" />
      </section>

      <section className="in-wrap store-campaign-block" aria-labelledby="store-campaign-close">
        <div className="ecommerce-closing">
          <SectionHead id="store-campaign-close" className="mb-0" title="Let’s talk about your store." />
          <div className="cta-pair">
            <ArrowButton href="#store-campaign-pricing" location="ecommerce_campaign_footer">{eventTypeId !== null || hostedUrl !== null ? "View my offer and book" : "View my offer"}</ArrowButton>
            <CampaignWhatsApp location="ecommerce_campaign_footer" source={source} />
          </div>
        </div>
      </section>
      <JsonLd data={faqJsonLd(faq)} />
    </CampaignChoice>
  );
}
