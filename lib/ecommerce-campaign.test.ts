import { describe, expect, it } from "vitest";
import { campaignSource, campaignWhatsAppMessage, type CampaignWhatsAppTemplates } from "@/content/ecommerce-campaign";
import { ecommerceCampaignPrice, hasTestimonialOffer } from "./pricing";

const INR_TERMS = { campaign: 20000, testimonial: 10000 };
const USD_TERMS = { campaign: 500, testimonial: 250 };

describe("Ecommerce Store offer price", () => {
  it("applies both discounts only when selected and keeps maintenance separate", () => {
    expect(ecommerceCampaignPrice("INR", false, INR_TERMS)).toMatchObject({ list: 65000, campaignDiscount: 20000, testimonialDiscount: 0, build: 45000, maintenance: 5999 });
    expect(ecommerceCampaignPrice("INR", true, INR_TERMS)).toMatchObject({ campaignDiscount: 20000, testimonialDiscount: 10000, build: 35000, maintenance: 5999 });
  });

  it("gives dollars an offer when the campaign has one", () => {
    expect(ecommerceCampaignPrice("USD", true, USD_TERMS)).toEqual({ list: 4500, campaignDiscount: 500, testimonialDiscount: 250, build: 3750, maintenance: 120 });
  });

  it("is the standard price with no discounts when there are no terms", () => {
    expect(ecommerceCampaignPrice("INR", true, null)).toEqual({ list: 65000, campaignDiscount: 0, testimonialDiscount: 0, build: 65000, maintenance: 5999 });
    expect(ecommerceCampaignPrice("USD", false, null)).toEqual({ list: 4500, campaignDiscount: 0, testimonialDiscount: 0, build: 4500, maintenance: 120 });
  });

  it("takes no testimonial discount when its amount is 0", () => {
    const terms = { campaign: 500, testimonial: 0 };
    expect(ecommerceCampaignPrice("USD", true, terms)).toMatchObject({ campaignDiscount: 500, testimonialDiscount: 0, build: 4000 });
    expect(hasTestimonialOffer("USD", terms)).toBe(false);
    expect(hasTestimonialOffer("INR", INR_TERMS)).toBe(true);
    expect(hasTestimonialOffer("INR", null)).toBe(false);
  });

  it("treats a blank dollar amount as no offer, whatever the testimonial amount", () => {
    expect(ecommerceCampaignPrice("USD", true, { campaign: 0, testimonial: 250 })).toMatchObject({ campaignDiscount: 0, testimonialDiscount: 0, build: 4500 });
    expect(hasTestimonialOffer("USD", { campaign: 0, testimonial: 250 })).toBe(false);
  });

  it("ignores terms that would leave nothing to pay", () => {
    expect(ecommerceCampaignPrice("USD", true, { campaign: 4000, testimonial: 500 })).toMatchObject({ campaignDiscount: 0, build: 4500 });
  });

  it("applies the custom monthly maintenance price only when opted into the testimonial", () => {
    expect(ecommerceCampaignPrice("INR", false, { campaign: 20000, testimonial: 10000, monthly: 3999 })).toMatchObject({ build: 45000, maintenance: 5999 });
    expect(ecommerceCampaignPrice("INR", true, { campaign: 20000, testimonial: 10000, monthly: 3999 })).toMatchObject({ build: 35000, maintenance: 3999 });
    expect(ecommerceCampaignPrice("USD", false, { campaign: 0, testimonial: 250, monthly: 89 })).toEqual({ list: 4500, campaignDiscount: 0, testimonialDiscount: 0, build: 4500, maintenance: 120 });
    expect(ecommerceCampaignPrice("USD", true, { campaign: 0, testimonial: 250, monthly: 89 })).toEqual({ list: 4500, campaignDiscount: 0, testimonialDiscount: 0, build: 4500, maintenance: 89 });
    expect(hasTestimonialOffer("USD", { campaign: 0, testimonial: 0, monthly: 89 })).toBe(true);
    expect(hasTestimonialOffer("USD", { campaign: 0, testimonial: 0, monthly: 120 })).toBe(false);
    expect(ecommerceCampaignPrice("INR", true, { campaign: 20000, testimonial: 10000, monthly: null }).maintenance).toBe(5999);
  });
});

const TEMPLATES: CampaignWhatsAppTemplates = {
  opener: "Hi BrandBasket! I scanned the QR code on your standee in our building and I'm interested in your managed Ecommerce Store. Can you tell me more? Ref K7Q2MX",
  withDiscount: "Hi BrandBasket! I scanned the QR code on your standee in our building and I'm interested in your managed Ecommerce Store with the {discount} off. Can you tell me more? Ref K7Q2MX",
};

describe("Ecommerce Store WhatsApp message", () => {
  const base = { source: null, code: "K7Q2MX", templates: TEMPLATES, discount: null, currency: "INR" } as const;

  it("fills the discount in rupees and in dollars, and ends with the code", () => {
    expect(campaignWhatsAppMessage({ ...base, discount: 20000 })).toContain("with the ₹20,000 off. Can you tell me more? Ref K7Q2MX");
    const usd = campaignWhatsAppMessage({ ...base, discount: 500, currency: "USD" });
    expect(usd).toContain("with the $500 off");
    expect(usd).not.toContain("₹");
    expect(usd.endsWith(" Ref K7Q2MX")).toBe(true);
  });

  it("uses the opener when the visitor has no discount", () => {
    expect(campaignWhatsAppMessage(base)).toBe(TEMPLATES.opener);
  });

  it("puts the testimonial choice before the code", () => {
    const message = campaignWhatsAppMessage({ ...base, discount: 20000, optedIn: true });
    expect(message).toMatch(/I opted in to the video testimonial offer and can share my experience after launch\. Ref K7Q2MX$/);
    expect(message.match(/Ref K7Q2MX/g)).toHaveLength(1);
  });

  it("falls back to built-in wording that names no amount when the platform sent nothing", () => {
    const plain = { source: null, code: null, templates: null, discount: null, currency: "INR" } as const;
    expect(campaignWhatsAppMessage(plain)).toBe("Hi BrandBasket! I'm interested in your managed Ecommerce Store. Can you tell me more?");
    expect(campaignWhatsAppMessage({ ...plain, currency: "USD" })).toBe("Hi BrandBasket! I'm interested in your managed Ecommerce Store. Can you tell me more?");
    expect(campaignWhatsAppMessage({ ...plain, source: "instagram" })).toContain("I saw your ad on Instagram and I'm interested");
    expect(campaignWhatsAppMessage({ ...plain, source: "building-standee", optedIn: true })).toContain("I scanned the QR code on your standee in our building");
    expect(campaignWhatsAppMessage({ ...plain, source: "building-standee", optedIn: true })).toContain("I opted in");
  });

  it("keeps the code on the fallback wording when the code is known but the platform did not answer", () => {
    expect(campaignWhatsAppMessage({ source: null, code: "K7Q2MX", templates: null, discount: null, currency: "USD" })).toBe("Hi BrandBasket! I'm interested in your managed Ecommerce Store. Can you tell me more? Ref K7Q2MX");
  });
});

describe("Ecommerce Store campaign source", () => {
  it("recognises Instagram and building QR arrivals", () => {
    expect(campaignSource(" Instagram ", "building-standee")).toBe("instagram");
    expect(campaignSource(undefined, "building-standee")).toBe("building-standee");
  });

  it("uses only configured sources and safely handles ambiguous parameters", () => {
    expect(campaignSource(["instagram", "building-standee"], "instagram")).toBe("instagram");
    expect(campaignSource("untrusted text")).toBeNull();
  });
});
