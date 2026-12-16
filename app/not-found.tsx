// app/not-found.tsx
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { ErrorExperience } from "@/components/errors/ErrorExperience";
import { Logo } from "@/components/shell/Logo";
import { NOT_FOUND_COPY } from "@/content/errors";

export const metadata: Metadata = { title: NOT_FOUND_COPY.metaTitle, robots: { index: false } };

/**
 * The 404 for addresses proxy.ts cannot hand to the site: /404 and unknown files. Without it Next shows its own bare screen.
 * A logo only, no navigation: Next sends this boundary along with every page, so it stays small.
 */
export default function RootNotFound(): ReactElement {
  return (
    <>
      <header className="in-wrap flex h-[72px] items-center">
        <Logo priority />
      </header>
      <main id="main">
        <ErrorExperience kind="not-found" underNav={false} />
      </main>
    </>
  );
}
