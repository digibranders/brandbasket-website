import { Minus } from "@phosphor-icons/react/dist/ssr";
import type { ReactElement, ReactNode } from "react";
import { Reveal } from "@/components/motion/Reveal";
import { Band } from "@/components/ui/Band";
import { Section } from "@/components/ui/Section";
import { SectionHead } from "@/components/ui/SectionHead";
import { StepsList } from "@/components/ui/StepsList";
import { TwoTierHead } from "@/components/ui/TwoTierHead";
import { ECOMMERCE_INCLUDES, ECOMMERCE_LAUNCH, ECOMMERCE_LIMITS, ECOMMERCE_MODULE_GROUPS, MODULE_HASH_PREFIX } from "@/content/ecommerce";
import type { Step } from "@/content/home";
import { EcommerceMerchantPreview } from "./EcommerceMerchantPreview";
import { EcommerceModuleTabs } from "./EcommerceModuleTabs";
import { EcommerceOrderJourney } from "./EcommerceOrderJourney";

/** The sections the Ecommerce page and its ad landing page share, so a change to one lands on both (owner, 2026-11-30). */

/** One count per group of modules under the hero; each opens its group in the modules band. */
export function EcommerceLedger(): ReactElement {
  return (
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
  );
}

/** The store's modules on the ink band, one group at a time. */
export function EcommerceModules(): ReactElement {
  return (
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
  );
}

/** "Run your store from one dashboard." with the sample dashboard. */
export function EcommerceDashboard(): ReactElement {
  return (
    <Band tone="sunken">
      <Section id="store-dashboard" className="ecommerce-anchor ecommerce-merchant-layout" labelledBy="ecommerce-merchant-heading">
        <span id="follow-an-order" className="ecommerce-merchant-anchor" aria-hidden="true" />
        <Reveal>
          <SectionHead id="ecommerce-merchant-heading" className="mb-0" title={<>Run your store <span className="pivot">from one dashboard.</span></>} lede="See what needs packing, update your catalog and keep stock accurate. We’ll show your team how to use the dashboard at handover." />
        </Reveal>
        <Reveal><EcommerceMerchantPreview /></Reveal>
      </Section>
    </Band>
  );
}

/** "Kickoff to launch." on an ink band: the steps beside the order journey. Each page words its own steps. */
export function EcommerceLaunch({ steps }: { readonly steps: readonly Step[] }): ReactElement {
  return (
    <Band tone="ink">
      <section aria-labelledby="ecommerce-launch" data-dock-hide className="in-wrap ecommerce-launch py-[clamp(56px,8vw,112px)]">
        <Reveal>
          <TwoTierHead id="ecommerce-launch" small={ECOMMERCE_LAUNCH.small} large={ECOMMERCE_LAUNCH.heading} onDark />
          <p className="mb-7 mt-[22px] max-w-[46ch] text-pretty text-[17px] leading-[1.65] text-action-ink/74">{ECOMMERCE_LAUNCH.lede}</p>
          <StepsList steps={steps} onDark />
        </Reveal>
        <Reveal><EcommerceOrderJourney /></Reveal>
      </section>
    </Band>
  );
}

/** "What is not included." */
export function EcommerceLimits(): ReactElement {
  return (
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
  );
}

interface ClosingProps {
  readonly id: string;
  readonly title: string;
  readonly body?: string;
  /** The button pair, on the dark card. */
  readonly children: ReactNode;
}

/** The dark closing card with the rattan ring. */
export function EcommerceClosing({ id, title, body, children }: ClosingProps): ReactElement {
  return (
    <div className="in-wrap pb-10">
      <section aria-labelledby={id} className="relative grid justify-items-start gap-[22px] overflow-hidden rounded-[32px] bg-action p-[clamp(32px,6vw,72px)] text-action-ink max-[560px]:p-5">
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-[60px] -right-[60px] size-[340px] rounded-full opacity-60 [background:repeating-conic-gradient(from_0deg,var(--rattan)_0_6deg,transparent_6deg_12deg)] [mask:radial-gradient(circle,transparent_46%,#000_47%,#000_70%,transparent_71%)]" />
        <h2 id={id} className="relative max-w-[16ch] font-display text-[clamp(32px,4.4vw,60px)] font-normal leading-none tracking-[-0.045em]">{title}</h2>
        {body === undefined ? null : <p className="relative max-w-[48ch] text-action-ink/72">{body}</p>}
        <div className="cta-pair relative z-[1]">{children}</div>
      </section>
    </div>
  );
}
