import { Check, CreditCard, Gauge, Package, RocketLaunch, ShieldCheck, Storefront, Truck } from "@phosphor-icons/react/dist/ssr";
import type { ReactElement } from "react";
import { JsonLd } from "@/components/JsonLd";
import { Reveal } from "@/components/motion/Reveal";
import { ArrowButton } from "@/components/ui/ArrowButton";
import { ArrowLink } from "@/components/ui/ArrowLink";
import { Band } from "@/components/ui/Band";
import { OfferLine } from "@/components/ui/OfferLine";
import { Section } from "@/components/ui/Section";
import { SectionHead } from "@/components/ui/SectionHead";
import { Faq } from "@/components/ui/Faq";
import { StepsList } from "@/components/ui/StepsList";
import { ECOMMERCE_FAQ, ECOMMERCE_HERO, ECOMMERCE_LABEL, ECOMMERCE_MODULES, ECOMMERCE_PATH, ECOMMERCE_SCOPE, ECOMMERCE_STEPS } from "@/content/ecommerce";
import { websiteOfferFor } from "@/content/home";
import { type Currency, formatMoney } from "@/lib/currency";
import { planPrice, siteBuildPrice } from "@/lib/pricing";
import { breadcrumbJsonLd, ecommerceServiceJsonLd, faqJsonLd } from "@/lib/seo/jsonld";
import { signupHref } from "@/lib/signup";
import { EcommerceMerchantPreview } from "./EcommerceMerchantPreview";
import { EcommerceOrderJourney } from "./EcommerceOrderJourney";

const MODULE_ICONS = [Storefront, Package, CreditCard, Truck, Gauge, RocketLaunch] as const;

export function EcommercePage({ currency }: { readonly currency: Currency }): ReactElement {
  const build = formatMoney(siteBuildPrice("ecommerce", currency), currency);
  const maintenance = formatMoney(planPrice("website", currency, "ecommerce"), currency);
  const checkout = signupHref({ website: true, social: false, ads: false }, false, "ecommerce");

  return (
    <div className="ecommerce-page">
      <section className="ecommerce-hero" aria-labelledby="ecommerce-heading">
        <div className="in-wrap ecommerce-hero-grid">
          <div className="ecommerce-hero-copy">
            <span className="ecommerce-hero-label">{ECOMMERCE_HERO.label}</span>
            <h1 id="ecommerce-heading"><span>{ECOMMERCE_HERO.headline}</span>{" "}<em>{ECOMMERCE_HERO.accent}</em></h1>
            <p>{ECOMMERCE_HERO.body}</p>
            <OfferLine currency={currency} offer={websiteOfferFor("ecommerce", currency)} />
            <div className="cta-pair">
              <ArrowButton href={checkout} location="ecommerce_hero">{ECOMMERCE_HERO.cta}</ArrowButton>
              <ArrowLink href="#store-dashboard">Explore the dashboard</ArrowLink>
            </div>
          </div>
          <EcommerceOrderJourney />
        </div>
      </section>

      <Band tone="sunken">
        <Section id="store-dashboard" className="ecommerce-anchor ecommerce-merchant-layout" labelledBy="ecommerce-merchant-heading">
          <span id="follow-an-order" className="ecommerce-merchant-anchor" aria-hidden="true" />
          <Reveal>
            <SectionHead id="ecommerce-merchant-heading" className="mb-0" title={<>Run your store <span className="pivot">from one dashboard.</span></>} lede="See what needs packing, update your catalog and keep stock accurate. We’ll show your team how to use the dashboard at handover." />
          </Reveal>
          <Reveal><EcommerceMerchantPreview /></Reveal>
        </Section>
      </Band>

      <Band tone="ink">
        <section id="store-includes" data-dock-hide className="in-wrap ecommerce-anchor py-[clamp(56px,8vw,112px)]" aria-labelledby="ecommerce-includes">
          <Reveal><SectionHead id="ecommerce-includes" onDark title={<>What’s included <span className="pivot">in the build.</span></>} /></Reveal>
          <ul className="ecommerce-modules">
            {ECOMMERCE_MODULES.map(({ title, body }, index) => {
              const Icon = MODULE_ICONS[index];
              return (
                <li key={title}>
                  <Reveal className="ecommerce-module" delay={(index % 3) * 45}>
                    <span className="ecommerce-module-icon"><Icon size={23} weight="duotone" aria-hidden="true" /></span>
                    <div><h3>{title}</h3><p>{body}</p></div>
                  </Reveal>
                </li>
              );
            })}
          </ul>
        </section>
      </Band>

      <Band tone="glow">
        <Section labelledBy="ecommerce-scope-heading">
          <Reveal><SectionHead id="ecommerce-scope-heading" title="What your price covers." /></Reveal>
          <div className="ecommerce-scope-grid">
            <article className="glass-panel">
              <Storefront className="ecommerce-scope-icon" size={28} weight="duotone" aria-hidden="true" />
              <h3>{build} to build</h3>
              <ul>{ECOMMERCE_SCOPE.build.map((item) => <li key={item}><Check size={17} aria-hidden="true" />{item}</li>)}</ul>
            </article>
            <article className="glass-panel glass-panel-warm">
              <ShieldCheck className="ecommerce-scope-icon" size={28} weight="duotone" aria-hidden="true" />
              <h3>{maintenance} per month</h3>
              <ul>{ECOMMERCE_SCOPE.maintenance.map((item) => <li key={item}><Check size={17} aria-hidden="true" />{item}</li>)}</ul>
            </article>
          </div>
          <p className="mt-5 max-w-[67ch] text-ink-2">{ECOMMERCE_SCOPE.note}</p>
        </Section>
      </Band>

      <Section labelledBy="ecommerce-launch">
        <Reveal>
          <SectionHead id="ecommerce-launch" title="From kickoff to launch." lede="Our target is 21 days once your catalog, brand assets and setup requirements are ready." />
          <StepsList steps={ECOMMERCE_STEPS} layout="columns" />
        </Reveal>
      </Section>

      <Band tone="sunken">
        <Section className="ecommerce-split" labelledBy="ecommerce-faq">
          <SectionHead id="ecommerce-faq" className="mb-0" title={<>Questions <span className="pivot">about your store?</span></>} lede="Third-party services and larger jobs, such as migrations or custom integrations, are scoped before work starts." />
          <Faq items={ECOMMERCE_FAQ} id="ecommerce-faq-items" />
        </Section>
      </Band>

      <Section labelledBy="ecommerce-start">
        <div className="ecommerce-closing">
          <SectionHead id="ecommerce-start" className="mb-0" title="Ready to open your store?" />
          <div className="cta-pair">
            <ArrowButton href={checkout} location="ecommerce_footer">{ECOMMERCE_HERO.cta}</ArrowButton>
            <ArrowLink href="/services/business-website">Explore Business Website Management</ArrowLink>
          </div>
        </div>
      </Section>
      <JsonLd data={ecommerceServiceJsonLd(currency)} />
      <JsonLd data={faqJsonLd(ECOMMERCE_FAQ)} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: ECOMMERCE_LABEL, path: ECOMMERCE_PATH }])} />
    </div>
  );
}
