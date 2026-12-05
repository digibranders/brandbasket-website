// content/platform-home.test.ts
import { describe, expect, it } from "vitest";
import { CURRENCIES } from "@/lib/currency";
import { ECOMMERCE_PATH } from "./ecommerce";
import { HOME_SERVICES, platformFaqFor, SHOWCASE_SERVICES } from "./platform-home";

describe("homepage FAQ", () => {
  it.each(CURRENCIES)("has at most ten distinct questions (%s)", (currency) => {
    const faq = platformFaqFor(currency);
    expect(faq.length).toBeLessThanOrEqual(10);
    expect(new Set(faq.map((item) => item.q)).size).toBe(faq.length);
  });
  it("answers the price in the page's currency, with GST only on rupee pages", () => {
    const inr = platformFaqFor("INR").find((item) => item.q === "How much does it cost?")?.a ?? "";
    const usd = platformFaqFor("USD").find((item) => item.q === "How much does it cost?")?.a ?? "";
    expect(inr).toContain("₹4,999 a month each, GST included");
    expect(inr).toContain("₹6,000 a month");
    expect(usd).toContain("$79 a month each, billed monthly");
    expect(usd).toContain("$99 a month");
    expect(JSON.stringify(platformFaqFor("USD"))).not.toMatch(/gst|tax|incl\./i);
  });
  it("offers no discount and no ad money", () => {
    for (const currency of CURRENCIES) expect(JSON.stringify(platformFaqFor(currency))).not.toMatch(/% off|discount|ad money|ad credit/i);
  });
  it("has no em or en dashes", () => {
    for (const currency of CURRENCIES) expect(JSON.stringify(platformFaqFor(currency))).not.toMatch(/[\u2013\u2014]/);
  });
});

describe("services showcase", () => {
  it("shows the business website, the ecommerce store, social media and paid ads, in that order", () => {
    expect(SHOWCASE_SERVICES.map((service) => service.id)).toEqual(["website", "ecommerce", "social", "ads"]);
    expect(SHOWCASE_SERVICES[0]?.name).toBe("Business Website Management");
    expect(SHOWCASE_SERVICES[1]?.href).toBe(ECOMMERCE_PATH);
  });
  it("keeps the basket's services to the three plans", () => {
    expect(HOME_SERVICES.map((service) => service.id)).toEqual(["website", "social", "ads"]);
  });
  it("has no em or en dashes", () => {
    expect(JSON.stringify(SHOWCASE_SERVICES)).not.toMatch(/[\u2013\u2014]/);
  });
});
