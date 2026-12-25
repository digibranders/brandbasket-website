// lib/seo/metadata.ts
import type { Metadata } from "next";
import { NOT_FOUND_COPY } from "@/content/errors";
import { isProductionSite, siteConfig } from "@/lib/site-config";
import type { RouteMeta } from "./routes";

/** Size and alt text of the default share image, shared with every other card (lib/og/share-image.tsx). */
export const SHARE_IMAGE_META = { width: 1200, height: 630, alt: `Your entire digital presence: Web, Social and Ads, managed with AI. ${siteConfig.name}.`, type: "image/png" } as const;

/** The site default share image, served by app/opengraph-image.tsx. */
const DEFAULT_SHARE_IMAGE = { url: "/opengraph-image", ...SHARE_IMAGE_META };

/** The homepage card: the same image as the default, kept at its own address because links were shared with it (app/share/home/route.tsx). */
export const HOME_SHARE_IMAGE_META = { url: "/share/home", width: SHARE_IMAGE_META.width, height: SHARE_IMAGE_META.height, alt: SHARE_IMAGE_META.alt } as const;

/** The "website LIVE" card, served by app/share/website/route.tsx: the Website service page only. */
export const WEBSITE_SHARE_IMAGE_META = { url: "/share/website", width: SHARE_IMAGE_META.width, height: SHARE_IMAGE_META.height, alt: `Get your business website live in 7 working days. Built for you. ${siteConfig.name}.` } as const;

/** The Social Media Management page card, served by app/share/social/route.tsx. */
export const SOCIAL_SHARE_IMAGE_META = { url: "/share/social", width: SHARE_IMAGE_META.width, height: SHARE_IMAGE_META.height, alt: `One price, four platforms: Instagram, Facebook, LinkedIn and Google. ${siteConfig.name}.` } as const;

/** The Ecommerce Website page card, served by app/share/ecommerce/route.tsx. */
export const ECOMMERCE_SHARE_IMAGE_META = { url: "/share/ecommerce", width: SHARE_IMAGE_META.width, height: SHARE_IMAGE_META.height, alt: `Your products. Your own store: Shop, Pay, Ship. Storefront, checkout and care, built for your brand. ${siteConfig.name}.` } as const;

/** The Ecommerce campaign landing page card, served by app/share/ecommerce-offer/route.tsx. */
export const ECOMMERCE_OFFER_SHARE_IMAGE_META = { url: "/share/ecommerce-offer", width: SHARE_IMAGE_META.width, height: SHARE_IMAGE_META.height, alt: `Open your own online store. Built for your brand. Ready to take orders. ${siteConfig.name}.` } as const;

/** Blog posts: OpenGraph "article" with its times, author and section. */
export interface ArticleMeta {
  readonly publishedTime?: string;
  readonly modifiedTime?: string;
  readonly authors?: readonly string[];
  readonly section?: string;
}

interface PageMetadataOptions {
  /** The route has its own opengraph-image file, so Next adds og:image and twitter:image itself. */
  readonly ownShareImage?: boolean;
  /** Makes the page an OpenGraph article. */
  readonly article?: ArticleMeta;
  /** The share image to use instead of the site default (a post's cover). */
  readonly image?: { readonly url: string; readonly width: number; readonly height: number; readonly alt: string };
}

/** Metadata for one page from its registry entry (lib/seo/routes.ts). */
export function pageMetadata(
  { title, description, path, noindex = false }: Pick<RouteMeta, "title" | "description" | "path" | "noindex">,
  { ownShareImage = false, article, image }: PageMetadataOptions = {},
): Metadata {
  const url = `${siteConfig.url}${path}`;
  // A page's openGraph replaces the layout's, file-generated image included, so pages without their own image name
  // the default. A present `images` key stops Next from adding a route's own file, so those pages leave it out.
  const images = ownShareImage ? {} : { images: [image ?? DEFAULT_SHARE_IMAGE] };
  return {
    // Registry titles are complete, so the layout's "%s | Brandbasket" template must not append the brand again.
    title: { absolute: title },
    description,
    alternates: { canonical: path, types: { "application/rss+xml": `${siteConfig.url}/blog/feed.xml` } },
    openGraph: { title, description, url, siteName: siteConfig.name, locale: "en_IN", ...(article === undefined ? { type: "website" as const } : { type: "article" as const, ...article, authors: article.authors === undefined ? undefined : [...article.authors] }), ...images },
    twitter: { card: "summary_large_image", title, description, ...images },
    // Only set the key when needed: a present-but-undefined key overrides the layout robots in Next's metadata merge.
    // Before launch the layout's "noindex, nofollow" applies everywhere, so a noindex page must not loosen it to follow.
    ...(noindex ? { robots: { index: false, follow: isProductionSite() } } : {}),
  };
}

/** Every 404. A page that calls notFound() needs it as well as not-found.tsx: the server uses the latter, but the browser then applies the page's own title. */
export const NOT_FOUND_METADATA: Metadata = { title: NOT_FOUND_COPY.metaTitle, robots: { index: false } };
