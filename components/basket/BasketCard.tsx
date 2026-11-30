"use client";
import type { Icon } from "@phosphor-icons/react";
import { Check, Globe, InstagramLogo, Megaphone } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import type { CSSProperties, ReactElement } from "react";
import { BASKET_CARD, headline, type Rich, slotLabel } from "@/content/basket-card";
import { useCurrency } from "@/components/currency/CurrencyProvider";
import { BASKET_COPY, moneyCopy } from "@/content/basket";
import { basket } from "@/lib/basket-store";
import { type Currency, formatMoney } from "@/lib/currency";
import { basketPlans, type BasketPick, isPlanPaused, MONITORING, monthlyTotal, PLAN_IDS, PLANS, type PlanId, planPrice } from "@/lib/pricing";
import { OutlineButton } from "../ui/OutlineButton";
import { PLAN_INK } from "./basket-view";
import { BasketCta } from "./BasketCta";
import { MonitoringRow } from "./MonitoringRow";
import { useBasket } from "./useBasket";
import { useMonitoring } from "./useMonitoring";
import { useSiteKind } from "./useSiteKind";

const ICON: Readonly<Record<PlanId, Icon>> = { website: Globe, social: InstagramLogo, ads: Megaphone };
/** Each stamp lands at its own slight angle, as a hand stamp would. */
const TILT: Readonly<Record<PlanId, string>> = { website: "-8deg", social: "6deg", ads: "-4deg" };

/** Ink variables for a plan's stamp. */
function inkStyle(id: PlanId): CSSProperties {
  return { "--c": PLAN_INK[id], "--r": TILT[id] } as CSSProperties;
}

export function RichText({ line }: { readonly line: Rich }): ReactElement {
  return <>{line.before}<b className="font-semibold">{line.strong}</b>{line.after}</>;
}

/** One plan slot: tapping it adds or removes the plan. */
function Slot({ id, pick, currency }: { readonly id: PlanId; readonly pick: BasketPick; readonly currency: Currency }): ReactElement {
  const on = pick[id];
  const kind = useSiteKind();
  const paused = isPlanPaused(id);
  const SlotIcon = ICON[id];
  return (
    <button
      type="button"
      disabled={paused}
      aria-pressed={paused ? undefined : on}
      aria-label={paused ? `${PLANS[id].name}, ${BASKET_COPY.comingSoon.toLowerCase()}` : slotLabel(id, on)}
      onClick={() => basket.set(id, !on)}
      style={inkStyle(id)}
      className="group grid cursor-pointer content-start justify-items-center gap-1 rounded-[18px] p-1.5 text-center text-ink disabled:pointer-events-none"
    >
      <span className="relative grid aspect-square w-[clamp(84px,11vw,116px)] place-items-center rounded-full border-2 border-dashed border-rattan-ink/40 bg-surface/60 transition-colors duration-300 ease-[var(--ease)] group-hover:border-rattan-ink/70 group-hover:bg-surface group-aria-pressed:border-transparent group-aria-pressed:bg-surface group-disabled:border-rattan-ink/20">
        <span aria-hidden="true" className="max-w-[9ch] font-mono text-[11px] leading-[1.3] tracking-[0.06em] text-rattan-ink group-aria-pressed:opacity-0">{paused ? BASKET_COPY.comingSoon : BASKET_CARD.tapHint}</span>
        {on ? (
          <span aria-hidden="true" className="stamp-in absolute inset-[6%] grid content-center place-items-center gap-0.5 rounded-full border-4 border-double border-[var(--c)] bg-[color-mix(in_srgb,var(--c)_7%,transparent)] text-[var(--c)] mix-blend-multiply">
            <SlotIcon weight="duotone" className="size-[clamp(26px,3vw,34px)]" />
            <i className="font-mono text-[11px] font-medium not-italic uppercase tracking-[0.16em]">{PLANS[id].short}</i>
          </span>
        ) : null}
        {on ? (
          <span aria-hidden="true" className="absolute right-[2%] top-[2%] grid size-7 place-items-center rounded-full bg-[var(--c)] text-surface shadow-[0_0_0_3px_var(--surface)] max-[560px]:size-6">
            <Check weight="bold" className="size-4 max-[560px]:size-3.5" />
          </span>
        ) : null}
      </span>
      <b className="mt-2 font-display text-base font-medium tracking-[-0.015em]">{PLANS[id].name}</b>
      <small className="num text-[13px] text-ink-2">{formatMoney(planPrice(id, currency, kind), currency)} {BASKET_COPY.perMonth}</small>
    </button>
  );
}

/** The loyalty card: a stamp per plan, then the basket actions (mock: .bcard). The reward track and fine print were removed at the owner's request, 2026-10-22. */
function StampCard({ pick, currency }: { readonly pick: BasketPick; readonly currency: Currency }): ReactElement {
  return (
    <div className="basket-weave relative grid gap-[22px] self-start overflow-hidden rounded-3xl border border-rattan/30 px-[26px] py-[26px] max-[560px]:px-4 max-[560px]:py-[22px]">
      <div className="flex items-start justify-between gap-4">
        <div className="grid gap-1">
          <h3 className="font-display text-[28px] font-medium leading-none tracking-[-0.035em] text-rattan-ink">{BASKET_CARD.title}</h3>
          <p className="max-w-[40ch] text-[15px] text-ink-2">{BASKET_CARD.intro}</p>
        </div>
        <Image src="/brand/brandbasket-mark.svg" alt="" width={40} height={40} className="size-10 flex-none" />
      </div>
      <div className="grid grid-cols-3 gap-3 max-[560px]:gap-1.5">
        {PLAN_IDS.map((id) => <Slot key={id} id={id} pick={pick} currency={currency} />)}
      </div>
      <MonitoringRow />
      <div className="cta-pair pt-1">
        <BasketCta location="plans" label={BASKET_CARD.checkoutCta} short={BASKET_CARD.checkoutCtaShort} anchor="dock" />
        <OutlineButton href="/pricing#compare" location="plans_compare" short={BASKET_COPY.compareShort}>{BASKET_COPY.compare}</OutlineButton>
      </div>
    </div>
  );
}

/** A receipt: the plans and the one offer, then the total at the foot, level with the Basket Card's actions (mock: .bsum; owner picked the receipt layout, 2026-10-22). */
function Summary({ pick, currency, withMonitoring }: { readonly pick: BasketPick; readonly currency: Currency; readonly withMonitoring: boolean }): ReactElement {
  const kind = useSiteKind();
  const monthly = monthlyTotal(pick, currency, withMonitoring, kind);
  return (
    <div className="flex flex-col items-start gap-3.5 rounded-3xl border border-line bg-surface p-[26px] max-[560px]:px-[18px] max-[560px]:py-[22px]">
      <div className="grid gap-2">
        <span className="text-[13px] text-ink-2">{BASKET_CARD.inBasket}</span>
        <ul aria-label={BASKET_CARD.inBasket} className="flex flex-wrap gap-1.5">
          {basketPlans(pick).map((plan) => (
            <li key={plan.id} style={inkStyle(plan.id)} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bg py-1 pl-1.5 pr-3 text-[13.5px] font-semibold">
              <span aria-hidden="true" className="grid size-[18px] place-items-center rounded-full bg-[var(--c)] text-surface"><Check weight="bold" className="size-3" /></span>
              {plan.name}
            </li>
          ))}
          {withMonitoring ? (
            <li className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bg py-1 pl-1.5 pr-3 text-[13.5px] font-semibold">
              <span aria-hidden="true" className="grid size-[18px] place-items-center rounded-full bg-ink text-surface"><Check weight="bold" className="size-3" /></span>
              {MONITORING.name}
            </li>
          ) : null}
        </ul>
      </div>
      <p aria-live="polite" className="text-balance font-display text-[clamp(24px,2.4vw,30px)] leading-[1.1] tracking-[-0.035em]">{headline(currency, withMonitoring)}</p>
      <div data-basket-total className="mt-auto grid w-full gap-1 border-t border-line pt-4">
        <span className="text-[13px] text-ink-2">{BASKET_CARD.totalLabel}</span>
        <p className="num flex flex-wrap items-baseline gap-x-3 gap-y-1 font-display">
          <span className="text-[clamp(42px,4.6vw,56px)] font-medium leading-none tracking-[-0.05em]">{formatMoney(monthly, currency)}</span>
          <small className="font-sans text-sm text-ink-2">{moneyCopy(currency).inclGst}</small>
        </p>
      </div>
    </div>
  );
}

/** The homepage receipt and Basket Card, side by side (mock: .ox-card; owner's pick, 2026-10-21). */
export function BasketCard(): ReactElement {
  const pick = useBasket();
  const withMonitoring = useMonitoring();
  const currency = useCurrency();
  return (
    <div id={BASKET_CARD.id} className="grid scroll-mt-28 gap-7 min-[1000px]:grid-cols-[1fr_1.4fr] min-[1000px]:gap-12">
      <Summary pick={pick} currency={currency} withMonitoring={withMonitoring} />
      <StampCard pick={pick} currency={currency} />
    </div>
  );
}
