"use client";

import type { ReactElement, ReactNode } from "react";
import { useSiteKind } from "@/components/basket/useSiteKind";

/** Shows the B2B or the ecommerce version of a part of the Website plan card, following the page-wide choice. B2B on the server and the first render. */
export function KindText({ b2b, ecommerce }: { readonly b2b: ReactNode; readonly ecommerce: ReactNode }): ReactElement {
  return <>{useSiteKind() === "ecommerce" ? ecommerce : b2b}</>;
}
