import { Minus, ShieldCheck, Storefront } from "@phosphor-icons/react/dist/ssr";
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
import { StepsList } from "@/components/ui/StepsList";
import { TwoTierHead } from "@/components/ui/TwoTierHead";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import { CLOSING_COPY } from "@/content/closing";
import { ECOMMERCE_CLOSING, ECOMMERCE_HERO, ECOMMERCE_INCLUDES, ECOMMERCE_LABEL, ECOMMERCE_LAUNCH, ECOMMERCE_LIMITS, ECOMMERCE_MODULE_GROUPS, ECOMMERCE_PATH, ECOMMERCE_PRICE, ECOMMERCE_SCOPE, ECOMMERCE_STEPS, ecommerceFaqFor, MODULE_HASH_PREFIX } from "@/content/ecommerce";
import { websiteOfferFor } from "@/content/home";
import { type Currency, formatMoney } from "@/lib/currency";
import { planPrice, siteBuildPrice } from "@/lib/pricing";
import { breadcrumbJsonLd, ecommerceServiceJsonLd, faqJsonLd } from "@/lib/seo/jsonld";
import { signupHref } from "@/lib/signup";
import { EcommerceMerchantPreview } from "./EcommerceMerchantPreview";
import { EcommerceModuleTabs } from "./EcommerceModuleTabs";
import { EcommerceOrderJourney } from "./EcommerceOrderJourney";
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
          <ul className="ecommerce-ledger">
            {ECOMMERCE_MODULE_GROUPS.map((group) => (
              <li key={group.id}>
                <a href={`${MODULE_HASH_PREFIX}${group.id}`}>
                  <b className="num">{group.modules.length}</b>
                  <strong>{group.name}</strong>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Band tone="ink">
        <section id="store-includes" data-dock-hide className="in-wrap ecommerce-anchor py-[clamp(56px,8vw,112px)]" aria-labelledby="ecommerce-includes">
          {ECOMMERCE_MODULE_GROUPS.map((group) => <span key={group.id} id={`${MODULE_HASH_PREFIX.slice(1)}${group.id}`} className="ecommerce-merchant-anchor" aria-hidden="true" />)}
          <Reveal>
            <TwoTierHead id="ecommerce-includes" small={ECOMMERCE_INCLUDES.small} large={ECOMMERCE_INCLUDES.heading} tier="step" onDark />
            <p className="mb-[clamp(24px,3vw,36px)] mt-3.5 max-w-[56ch] text-[17.5px] text-action-ink/74">{ECOMMERCE_INCLUDES.lede}</p>
          </Reveal>
          <EcommerceModuleTabs />
        </section>
      </Band>

      <Band tone="sunken">
        <Section id="store-dashboard" className="ecommerce-anchor ecommerce-merchant-layout" labelledBy="ecommerce-merchant-heading">
          <span id="follow-an-order" className="ecommerce-merchant-anchor" aria-hidden="true" />
          <Reveal>
            <SectionHead id="ecommerce-merchant-heading" className="mb-0" title={<>Run your store <span className="pivot">from one dashboard.</span></>} lede="See what needs packing, update your catalog and keep stock accurate. We’ll show your team how to use the dashboard at handover." />
          </Reveal>
          <Reveal><EcommerceMerchantPreview /></Reveal>
        </Section>
      </Band>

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

      <Band tone="ink">
        <section aria-labelledby="ecommerce-launch" data-dock-hide className="in-wrap ecommerce-launch py-[clamp(56px,8vw,112px)]">
          <Reveal>
            <TwoTierHead id="ecommerce-launch" small={ECOMMERCE_LAUNCH.small} large={ECOMMERCE_LAUNCH.heading} onDark />
            <p className="mb-7 mt-[22px] max-w-[46ch] text-pretty text-[17px] leading-[1.65] text-action-ink/74">{ECOMMERCE_LAUNCH.lede}</p>
            <StepsList steps={ECOMMERCE_STEPS} onDark />
          </Reveal>
          <Reveal><EcommerceOrderJourney /></Reveal>
        </section>
      </Band>

      <Promises />

      <Section labelledBy="ecommerce-limits" tight>
        <Reveal>
          <div className="grid gap-8 rounded-[28px] bg-sunken px-[clamp(22px,4vw,48px)] py-[clamp(26px,4vw,44px)] min-[980px]:grid-cols-[0.8fr_1.2fr] min-[980px]:gap-16">
            <SectionHead id="ecommerce-limits" className="mb-0" title={ECOMMERCE_LIMITS.heading} lede={ECOMMERCE_LIMITS.lede} step />
            <ul className="grid content-start gap-3">
              {ECOMMERCE_LIMITS.items.map((item) => (
                <li key={item} className="grid grid-cols-[20px_1fr] items-start gap-2.5 text-[16px] leading-[1.4] text-ink-2">
                  <Minus aria-hidden="true" className="mt-px size-[18px] opacity-70" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </Section>

      <Section className="ecommerce-split" labelledBy="ecommerce-faq" tight>
        <SectionHead id="ecommerce-faq" className="mb-0" title={<>Questions <span className="pivot">about your store?</span></>} />
        <Faq items={faqItems} id="ecommerce-faq-items" />
      </Section>

      <div className="in-wrap pb-10">
        <section aria-labelledby="ecommerce-start" className="relative grid justify-items-start gap-[22px] overflow-hidden rounded-[32px] bg-action p-[clamp(32px,6vw,72px)] text-action-ink max-[560px]:p-5">
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-[60px] -right-[60px] size-[340px] rounded-full opacity-60 [background:repeating-conic-gradient(from_0deg,var(--rattan)_0_6deg,transparent_6deg_12deg)] [mask:radial-gradient(circle,transparent_46%,#000_47%,#000_70%,transparent_71%)]" />
          <h2 id="ecommerce-start" className="relative max-w-[16ch] font-display text-[clamp(32px,4.4vw,60px)] font-normal leading-none tracking-[-0.045em]">{ECOMMERCE_CLOSING.title}</h2>
          <p className="relative max-w-[48ch] text-action-ink/72">{ECOMMERCE_CLOSING.body(build, maintenance)}</p>
          <div className="cta-pair relative z-[1]">
            <ArrowButton href={checkout} location="ecommerce_footer" tone="inverse">{ECOMMERCE_HERO.cta}</ArrowButton>
            <WhatsAppButton location="ecommerce_footer" tone="inverse" short={CLOSING_COPY.whatsappShort} />
          </div>
        </section>
      </div>
      <JsonLd data={ecommerceServiceJsonLd(currency)} />
      <JsonLd data={faqJsonLd(faqItems)} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: ECOMMERCE_LABEL, path: ECOMMERCE_PATH }])} />
    </div>
  );
}
