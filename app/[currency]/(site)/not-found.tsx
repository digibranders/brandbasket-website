// app/not-found.tsx
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { ErrorExperience } from "@/components/errors/ErrorExperience";
import { NOT_FOUND_METADATA } from "@/lib/seo/metadata";

export const metadata: Metadata = NOT_FOUND_METADATA;

export default function NotFound(): ReactElement {
  return <ErrorExperience kind="not-found" underNav />;
}
