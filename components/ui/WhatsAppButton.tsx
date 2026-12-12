// components/ui/WhatsAppButton.tsx
import { ArrowRight, WhatsappLogo } from "@phosphor-icons/react/dist/ssr";
import type { ReactElement } from "react";
import { trackAttrs } from "@/lib/analytics";
import { businessDetails } from "@/lib/site-config";
import { outlineClasses, PhoneLabel } from "./OutlineButton";

interface WhatsAppButtonProps {
  /** Where the button sits, reported with its whatsapp_click event. */
  readonly location: string;
  readonly label?: string;
  /** What to say instead of the label on a phone. */
  readonly short?: string;
  readonly tone?: "default" | "inverse";
  /** A first message to have ready in the chat. Without it the chat opens empty. */
  readonly message?: string;
  /** Render a high-emphasis filled WhatsApp pill for single-CTA landing pages. */
  readonly prominent?: boolean;
}

const PROMINENT_CLASSES =
  "group inline-flex h-[54px] items-center justify-center gap-3 whitespace-nowrap rounded-full bg-[var(--whatsapp)] px-7 font-display text-[15.5px] font-semibold tracking-[-0.01em] text-action-ink shadow-[0_14px_28px_-10px_color-mix(in_srgb,var(--whatsapp)_55%,transparent),inset_0_1px_0_color-mix(in_srgb,var(--action-ink)_22%,transparent)] transition-[transform,background-color,box-shadow] duration-300 ease-[var(--ease)] hover:-translate-y-px hover:bg-[color-mix(in_srgb,var(--whatsapp)_88%,var(--ink))] hover:shadow-[0_18px_32px_-10px_color-mix(in_srgb,var(--whatsapp)_62%,transparent)] active:translate-y-0 active:scale-[0.98]";

export function WhatsAppButton({ location, label = "Chat on WhatsApp", short, tone = "default", message, prominent = false }: WhatsAppButtonProps): ReactElement {
  const href = message === undefined ? businessDetails.whatsappHref : `${businessDetails.whatsappHref}?text=${encodeURIComponent(message)}`;
  if (prominent) {
    return (
      <a href={href} target="_blank" rel="noopener" {...trackAttrs("whatsapp_click", location)} className={`${PROMINENT_CLASSES} max-[560px]:w-full`}>
        <WhatsappLogo aria-hidden="true" weight="fill" className="size-5 shrink-0 text-action-ink" />
        <PhoneLabel full={label} short={short} />
        <ArrowRight aria-hidden="true" className="size-[18px] shrink-0 transition-transform duration-300 ease-[var(--ease)] group-hover:translate-x-[3px]" />
      </a>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener" {...trackAttrs("whatsapp_click", location)} className={`${outlineClasses(tone)} pl-[18px] pr-6`}>
      <WhatsappLogo aria-hidden="true" weight="fill" className="size-5 text-[var(--whatsapp)]" />
      <PhoneLabel full={label} short={short} />
    </a>
  );
}
