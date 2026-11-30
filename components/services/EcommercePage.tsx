import { ShieldCheck, Storefront } from "@phosphor-icons/react/dist/ssr";
import type { ReactElement } from "react";
import { JsonLd } from "@/components/JsonLd";
import { Promises } from "@/components/home/Promises";
import { Responsibility } from "@/components/home/Responsibility";
import { Panel } from "@/components/home/WhatYouGet";
import { Reveal } from "@/components/motion/Reveal";
import { ArrowButton } from "@/components/ui/ArrowButton";
import { Band } from "@/components/ui/Band";
import { Faq } from "@/components/ui/Faq";
import { OfferLine } from "@/components/ui/OfferLine";
import { Section } from "@/components/ui/Section";
import { SectionHead } from "@/components/ui/SectionHead";
import { TwoTierHead } from "@/components/ui/TwoTierHead";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import { CLOSING_COPY } from "@/content/closing";
import { ECOMMERCE_CLOSING, ECOMMERCE_HERO, ECOMMERCE_LABEL, ECOMMERCE_PATH, ECOMMERCE_PRICE, ECOMMERCE_SCOPE, ECOMMERCE_STEPS, ecommerceFaqFor } from "@/content/ecommerce";
import { websiteOfferFor } from "@/content/home";
import { type Currency, formatMoney } from "@/lib/currency";
import { planPrice, siteBuildPrice } from "@/lib/pricing";
import { breadcrumbJsonLd, ecommerceServiceJsonLd, faqJsonLd } from "@/lib/seo/jsonld";
import { signupHref } from "@/lib/signup";
import { EcommerceClosing, EcommerceDashboard, EcommerceLaunch, EcommerceLedger, EcommerceLimits, EcommerceModules } from "./EcommerceSections";
import { EcommerceStorePreview } from "./EcommerceStorePreview";

/**
 * /services/ecommerce-website (owner's pick 2026-11-30; this page is now ahead of docs/design/ecommerce-page-mock.html). The hero's sample shop
 * takes the visitor's own store name; the count strip under it opens each group of the brochure's modules.
 */
export function EcommercePage({ currency }: { readonly currency: Currency }): ReactElement {
  const build = formatMoney(siteBuildPrice("ecommerce", currency), currency);
  const maintenance = formatMoney(planPrice("website", currency, "ecommerce"), currency);
  const faqItems = ecommerceFaqFor(currency);
  const checkout = signupHref({ website: true, social: false, ads: false }, false, "ecommerce");

  return (
    <div className="ecommerce-page">
      <section className="ecommerce-hero" aria-labelledby="ecommerce-heading">
        <div className="in-wrap ecommerce-hero-stack">
          <div className="ecommerce-hero-grid ecommerce-hero-grid-shop">
            <div className="ecommerce-hero-copy">
              <h1 id="ecommerce-heading"><span>{ECOMMERCE_HERO.headline}</span>{" "}<em>{ECOMMERCE_HERO.accent}</em></h1>
              <p>{ECOMMERCE_HERO.body}</p>
              <OfferLine currency={currency} offer={websiteOfferFor("ecommerce", currency)} />
              <div className="cta-pair">
                <ArrowButton href={checkout} location="ecommerce_hero">{ECOMMERCE_HERO.cta}</ArrowButton>
                <WhatsAppButton location="ecommerce_hero" short={CLOSING_COPY.whatsappShort} />
              </div>
            </div>
            <EcommerceStorePreview />
          </div>
          <EcommerceLedger />
        </div>
      </section>

      <EcommerceModules />

      <EcommerceDashboard />

      <Responsibility />

      <Band tone="glow" className="py-[clamp(56px,7vw,96px)]">
        <section aria-labelledby="ecommerce-scope-heading" className="in-wrap">
          <Reveal><TwoTierHead id="ecommerce-scope-heading" small={ECOMMERCE_PRICE.small} large={ECOMMERCE_PRICE.heading} tier="step" className="mb-[clamp(24px,3vw,36px)]" /></Reveal>
          <Reveal>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-5 min-[900px]:grid-cols-2 min-[900px]:gap-6">
              <Panel panel={{ title: `${build} to build`, pill: ECOMMERCE_PRICE.buildPill, items: ECOMMERCE_PRICE.build }} mark={Storefront} />
              <Panel panel={{ title: `${maintenance} per month`, pill: ECOMMERCE_PRICE.runPill[currency], items: ECOMMERCE_PRICE.run }} mark={ShieldCheck} warm />
            </div>
            <p className="mt-5 max-w-[67ch] text-ink-2">{ECOMMERCE_SCOPE.note}</p>
          </Reveal>
        </section>
      </Band>

      <EcommerceLaunch steps={ECOMMERCE_STEPS} />

      <Promises />

      <EcommerceLimits />

      <Section className="ecommerce-split" labelledBy="ecommerce-faq" tight>
        <div className="min-[960px]:sticky min-[960px]:top-28 min-[960px]:self-start">
          <SectionHead id="ecommerce-faq" className="mb-0" title={<>Questions <span className="pivot">about your store?</span></>} />
        </div>
        <Faq items={faqItems} id="ecommerce-faq-items" />
      </Section>

      <EcommerceClosing id="ecommerce-start" title={ECOMMERCE_CLOSING.title} body={ECOMMERCE_CLOSING.body(build, maintenance)}>
        <ArrowButton href={checkout} location="ecommerce_footer" tone="inverse">{ECOMMERCE_HERO.cta}</ArrowButton>
        <WhatsAppButton location="ecommerce_footer" tone="inverse" short={CLOSING_COPY.whatsappShort} />
      </EcommerceClosing>
      <JsonLd data={ecommerceServiceJsonLd(currency)} />
      <JsonLd data={faqJsonLd(faqItems)} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: ECOMMERCE_LABEL, path: ECOMMERCE_PATH }])} />
    </div>
  );
}
