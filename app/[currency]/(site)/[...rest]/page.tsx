// app/[currency]/[...rest]/page.tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NOT_FOUND_METADATA } from "@/lib/seo/metadata";

export const metadata: Metadata = NOT_FOUND_METADATA;

/**
 * Any address with no page of its own. proxy.ts puts every page request under /inr or /usd, so the 404 has to be raised here, inside
 * the layout, for the not-found screen to carry the nav and footer (an unmatched route would show the bare default 404).
 */
export default function UnknownPage(): never {
  notFound();
}
