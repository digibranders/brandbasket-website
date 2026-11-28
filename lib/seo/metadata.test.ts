// lib/seo/metadata.test.ts
import { describe, expect, it, vi } from "vitest";
import { ECOMMERCE_OFFER_SHARE_IMAGE_META, ECOMMERCE_SHARE_IMAGE_META, HOME_SHARE_IMAGE_META, pageMetadata, SOCIAL_SHARE_IMAGE_META, WEBSITE_SHARE_IMAGE_META } from "./metadata";

const base = { title: "t", description: "d", path: "/" };

describe("pageMetadata", () => {
  it("leaves robots unset so the layout value is inherited", () => {
    expect("robots" in pageMetadata(base)).toBe(false);
  });

  it("marks noindex pages nofollow too while indexing is off", () => {
    expect(pageMetadata({ ...base, noindex: true }).robots).toEqual({ index: false, follow: false });
  });

  it("marks noindex pages as not indexed but followed once indexing is on", () => {
    vi.stubEnv("SITE_INDEXING", "on");
    vi.stubEnv("VERCEL_ENV", "production");
    expect(pageMetadata({ ...base, noindex: true }).robots).toEqual({ index: false, follow: true });
    vi.unstubAllEnvs();
  });

  it("sets the registry title as an absolute title", () => {
    expect(pageMetadata(base).title).toEqual({ absolute: "t" });
  });

  it("names the default share image unless the route has its own", () => {
    const image = { url: "/opengraph-image", width: 1200, height: 630, alt: "Your entire digital presence: Web, Social and Ads, managed with AI. Brandbasket.", type: "image/png" };
    expect(pageMetadata(base).openGraph).toMatchObject({ images: [image] });
    expect(pageMetadata(base).twitter).toMatchObject({ images: [image] });
    expect("images" in (pageMetadata(base, { ownShareImage: true }).openGraph ?? {})).toBe(false);
    expect("images" in (pageMetadata(base, { ownShareImage: true }).twitter ?? {})).toBe(false);
  });

  it("builds the canonical and open graph url from the path", () => {
    const meta = pageMetadata({ ...base, path: "/pricing" });
    expect(meta.alternates?.canonical).toBe("/pricing");
    expect(meta.openGraph).toMatchObject({ url: "https://www.brandbasket.in/pricing" });
  });

  it("names the homepage, Website, Social Media and Ecommerce cards when a page passes them, without a price", () => {
    for (const image of [HOME_SHARE_IMAGE_META, WEBSITE_SHARE_IMAGE_META, SOCIAL_SHARE_IMAGE_META, ECOMMERCE_SHARE_IMAGE_META, ECOMMERCE_OFFER_SHARE_IMAGE_META]) {
      expect(pageMetadata(base, { image }).openGraph).toMatchObject({ images: [image] });
      expect(pageMetadata(base, { image }).twitter).toMatchObject({ images: [image] });
      expect(`${image.url} ${image.alt}`).not.toMatch(/[₹$]|\d+% off/);
    }
  });

  it("makes an article of a post, with its own share image", () => {
    const image = { url: "https://media.brandbasket.in/blog/cover.jpg", width: 1200, height: 630, alt: "A shop front" };
    const meta = pageMetadata(base, { article: { publishedTime: "2026-10-05T04:30:00.000Z", modifiedTime: "2026-10-12T06:00:00.000Z", authors: ["Ananya Kulkarni"], section: "Website basics" }, image });
    expect(meta.openGraph).toMatchObject({ type: "article", publishedTime: "2026-10-05T04:30:00.000Z", modifiedTime: "2026-10-12T06:00:00.000Z", authors: ["Ananya Kulkarni"], section: "Website basics", images: [image] });
    expect(meta.twitter).toMatchObject({ images: [image] });
  });
});
