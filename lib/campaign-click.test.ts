import { describe, expect, it } from "vitest";
import type { ConversionEvent } from "./analytics";
import { campaignClickBody } from "./campaign-click";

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
