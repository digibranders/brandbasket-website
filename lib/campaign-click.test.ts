import { describe, expect, it } from "vitest";
import type { ConversionEvent } from "./analytics";
import { campaignClickBody, whatsAppHrefWithRef } from "./campaign-click";

const cta = (location: string): ConversionEvent => ({ name: "cta_click", properties: { location, plans: "none" } });
const whatsapp = (location: string): ConversionEvent => ({ name: "whatsapp_click", properties: { location } });

describe("campaignClickBody", () => {
  it("maps each button to its event when the page has a code", () => {
    expect(campaignClickBody("K7Q2MX", cta("ecommerce_campaign_hero"))).toEqual({ code: "K7Q2MX", event: "price_click" });
    expect(campaignClickBody("K7Q2MX", cta("ecommerce_campaign_footer"))).toEqual({ code: "K7Q2MX", event: "price_click" });
    expect(campaignClickBody("K7Q2MX", whatsapp("ecommerce_campaign_price"))).toEqual({ code: "K7Q2MX", event: "whatsapp_click" });
    expect(campaignClickBody("K7Q2MX", cta("ecommerce_campaign_booking"))).toEqual({ code: "K7Q2MX", event: "booking_start" });
  });

  it("sends nothing without a code", () => {
    for (const conversion of [cta("ecommerce_campaign_hero"), whatsapp("ecommerce_campaign_price"), cta("ecommerce_campaign_booking")]) {
      expect(campaignClickBody(undefined, conversion)).toBeNull();
      expect(campaignClickBody("", conversion)).toBeNull();
    }
  });

  it("ignores clicks that are not the campaign's", () => {
    expect(campaignClickBody("K7Q2MX", cta("home_hero"))).toBeNull();
    expect(campaignClickBody("K7Q2MX", { name: "basket_open", properties: { location: "nav" } })).toBeNull();
  });
});

describe("whatsAppHrefWithRef", () => {
  const BARE = "https://wa.me/918668610953";

  it("opens the chat with a plain opener and the code when the link had no message", () => {
    const text = new URL(whatsAppHrefWithRef(BARE, "K7Q2")).searchParams.get("text");
    expect(text).toBe("Hi BrandBasket! Ref K7Q2");
  });

  it("adds the code to the end of the message the link had", () => {
    const href = `${BARE}?text=${encodeURIComponent("Hello, I have a question.")}`;
    expect(new URL(whatsAppHrefWithRef(href, "K7Q2")).searchParams.get("text")).toBe("Hello, I have a question. Ref K7Q2");
  });

  it("leaves a link that already names the code, and any link that is not wa.me, as it is", () => {
    const named = `${BARE}?text=${encodeURIComponent("Hi! Ref k7q2")}`;
    expect(whatsAppHrefWithRef(named, "K7Q2")).toBe(named);
    expect(whatsAppHrefWithRef("https://example.com/", "K7Q2")).toBe("https://example.com/");
    expect(whatsAppHrefWithRef("tel:+918668610953", "K7Q2")).toBe("tel:+918668610953");
  });
});
