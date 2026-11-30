import type { ReactElement } from "react";
import { compareCopy, PRICING_HERO } from "@/content/pricing";
import type { Currency } from "@/lib/currency";

/**
 * Pricing hero (owner, 2026-11-30): a dark card like the closing card, the plan cards pulling up into its lower edge. The old basket, offer
 * line and the "Which plan fits you?" heading are gone: the plan cards, the basket dock and the closing section already say it. The nav
 * has no dark-top mode, so the dark ground is an inset card below it, not a full-bleed band. Copy is locked. No Reveal: the hero paints at once.
 */
export function PricingHero({ currency }: { readonly currency: Currency }): ReactElement {
  return (
    <section data-dock-hide aria-labelledby="h-pricing" className="[background:var(--hero)]">
      <div className="in-wrap pt-[104px]">
        <div className="relative overflow-hidden rounded-[32px] bg-action px-[clamp(24px,5vw,64px)] pb-[clamp(120px,13vw,176px)] pt-[clamp(40px,6vw,72px)] text-action-ink max-[560px]:px-5">
          <span aria-hidden="true" className="pointer-events-none absolute -right-[70px] -top-[90px] size-[380px] rounded-full opacity-60 max-[760px]:-right-[110px] max-[760px]:-top-[120px] max-[760px]:opacity-25 [background:repeating-conic-gradient(from_0deg,var(--rattan)_0_6deg,transparent_6deg_12deg)] [mask:radial-gradient(circle,transparent_46%,#000_47%,#000_70%,transparent_71%)]" />
          <h1 id="h-pricing" className="relative font-display text-[clamp(40px,5.2vw,72px)] font-normal leading-none tracking-[-0.05em]">
            {PRICING_HERO.title} <em className="font-light not-italic text-rattan min-[760px]:block">{PRICING_HERO.accent}</em>
          </h1>
          <p className="relative mt-5 max-w-[46ch] text-pretty text-[clamp(16px,1.3vw,18px)] leading-[1.6] text-action-ink/74">{compareCopy(currency).lede}</p>
        </div>
      </div>
    </section>
  );
}
