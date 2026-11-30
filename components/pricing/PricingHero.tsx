import type { ReactElement } from "react";
import { PRICING_HERO } from "@/content/pricing";

/**
 * Pricing hero: the heading alone (owner, 2026-11-30). The offer line, the basket and its total were removed because the plan cards
 * below, the basket dock and the closing section already say the same things. Copy is locked. No Reveal here: the hero paints at once.
 */
export function PricingHero(): ReactElement {
  return (
    <section data-dock-hide aria-labelledby="h-pricing" className="[background:var(--hero)]">
      <div className="in-wrap pb-6 pt-32 min-[1000px]:pb-8">
        <h1 id="h-pricing" className="font-display text-[clamp(40px,5.2vw,72px)] font-normal leading-none tracking-[-0.05em]">
          {PRICING_HERO.title} <em className="font-light not-italic text-rattan-text min-[760px]:block">{PRICING_HERO.accent}</em>
        </h1>
      </div>
    </section>
  );
}
