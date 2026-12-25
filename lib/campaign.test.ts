import { afterEach, describe, expect, it, vi } from "vitest";
import { campaignWhatsAppMessage } from "@/content/ecommerce-campaign";
import { campaignOffer, getCampaign, getDefaultCampaign, type Campaign } from "./campaign";
import { ecommerceCampaignPrice } from "./pricing";

const ENV = { url: "https://app.example.test", token: "t".repeat(32) };
const BODY: Campaign = {
  code: "K7Q2MX",
  type: "standee",
  offer: "store",
  destination: "offer_page",
  state: "live",
  endsOn: null,
  whatsapp: { opener: "Hi! Ref K7Q2MX", withDiscount: "Hi, {discount} off. Ref K7Q2MX" },
  terms: { INR: { campaign: 20000, testimonial: 10000, monthly: null }, USD: null },
};

const json = (body: unknown, status = 200): Response => Response.json(body, { status });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("getCampaign", () => {
  it("fetches with the bearer token, past the shared cache", async () => {
    const fetcher = vi.fn(async () => json(BODY));
    expect(await getCampaign("k7q-2mx", { env: ENV, fetcher })).toEqual(BODY);
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://app.example.test/api/campaigns/K7Q2MX");
    expect(init.headers).toMatchObject({ authorization: `Bearer ${ENV.token}` });
    expect(init.cache).toBe("no-store");
  });

  it("reuses an answer for 60 seconds at most, so a paused campaign stops discounting even after a quiet spell", async () => {
    const fetcher = vi.fn(async () => json(BODY));
    let now = 1_000_000;
    const options = { env: ENV, fetcher, now: () => now };
    expect((await getCampaign("DDDDDD", options))?.state).toBe("live");
    now += 59_000;
    expect((await getCampaign("DDDDDD", options))?.state).toBe("live");
    expect(fetcher).toHaveBeenCalledTimes(1);
    now += 2_000;
    fetcher.mockResolvedValueOnce(json({ ...BODY, state: "paused" }));
    expect((await getCampaign("DDDDDD", options))?.state).toBe("paused");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    now += 61_000;
    fetcher.mockResolvedValueOnce(json({}, 500));
    expect(await getCampaign("DDDDDD", options)).toBeNull();
  });

  it("never fetches a code that fails the pattern", async () => {
    const fetcher = vi.fn(async () => json(BODY));
    expect(await getCampaign("K7Q2M0", { env: ENV, fetcher })).toBeNull();
    expect(await getCampaign("../default", { env: ENV, fetcher })).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("returns null for a 401, a 500, a network failure and bad JSON", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(await getCampaign("AAAAAA", { env: ENV, fetcher: async () => json({}, 401) })).toBeNull();
    expect(await getCampaign("AAAAAB", { env: ENV, fetcher: async () => json({}, 500) })).toBeNull();
    expect(await getCampaign("AAAAAC", { env: ENV, fetcher: async () => Promise.reject(new TypeError("down")) })).toBeNull();
    expect(await getCampaign("AAAAAD", { env: ENV, fetcher: async () => new Response("not json", { status: 200 }) })).toBeNull();
    expect(await getCampaign("AAAAAE", { env: ENV, fetcher: async () => json({ ...BODY, state: "weird" }) })).toBeNull();
  });

  it("returns null without calling anything when the platform is not configured", async () => {
    const fetcher = vi.fn(async () => json(BODY));
    expect(await getCampaign("AAAAAF", { env: null, fetcher })).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("remembers an unknown code for a short while, then asks again", async () => {
    const fetcher = vi.fn(async () => json({ error: "No such campaign." }, 404));
    let now = 1_000_000;
    const options = { env: ENV, fetcher, now: () => now };
    expect(await getCampaign("BBBBBB", options)).toBeNull();
    expect(await getCampaign("BBBBBB", options)).toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(1);
    now += 31_000;
    expect(await getCampaign("BBBBBB", options)).toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("keeps a paused or ended campaign", async () => {
    const ended = { ...BODY, state: "ended" as const };
    expect((await getCampaign("CCCCCC", { env: ENV, fetcher: async () => json(ended) }))?.state).toBe("ended");
  });
});

describe("getDefaultCampaign", () => {
  it("asks for the default and does not cache a failure", async () => {
    const fetcher = vi.fn(async () => json({ ...BODY, code: "DEFAUL" }));
    expect((await getDefaultCampaign({ env: ENV, fetcher }))?.code).toBe("DEFAUL");
    expect((fetcher.mock.calls[0] as unknown as [string])[0]).toBe("https://app.example.test/api/campaigns/default");
  });
});

describe("campaignOffer", () => {
  const usdBody: Campaign = { ...BODY, terms: { INR: { campaign: 20000, testimonial: 10000, monthly: null }, USD: { campaign: 500, testimonial: 250, monthly: 89 } } };

  it("gives a live campaign's terms for the visitor's currency", () => {
    expect(campaignOffer(usdBody, null, "USD")).toMatchObject({ terms: { campaign: 500, testimonial: 250, monthly: 89 }, code: "K7Q2MX" });
    expect(campaignOffer(BODY, null, "USD").terms).toBeNull();
  });

  it("keeps the code but sells at the standard price when the campaign is paused or ended", () => {
    for (const state of ["paused", "ended"] as const) {
      const offer = campaignOffer({ ...usdBody, state }, "K7Q2MX", "INR");
      expect(offer).toMatchObject({ terms: null, code: "K7Q2MX" });
      expect(offer.templates).not.toBeNull();
    }
  });

  it("stops the discount after the campaign's last day in India, whatever state the platform last gave", () => {
    const ends: Campaign = { ...BODY, endsOn: "2027-01-31" };
    // 23:59 IST on the last day, then midnight IST.
    expect(campaignOffer(ends, null, "INR", new Date("2027-01-31T18:29:00Z")).terms).not.toBeNull();
    expect(campaignOffer(ends, null, "INR", new Date("2027-01-31T18:30:00Z"))).toMatchObject({ terms: null, code: "K7Q2MX" });
    expect(campaignOffer(BODY, null, "INR", new Date("2030-01-01T00:00:00Z")).terms).not.toBeNull();
  });

  it("with the platform unreachable: standard price, no invented discount, WhatsApp still carries the code", () => {
    const offer = campaignOffer(null, "K7Q2MX", "INR");
    expect(offer).toEqual({ terms: null, code: "K7Q2MX", templates: null });
    expect(ecommerceCampaignPrice("INR", true, offer.terms)).toMatchObject({ campaignDiscount: 0, testimonialDiscount: 0, build: 65000 });
    const message = campaignWhatsAppMessage({ source: "instagram", code: offer.code, templates: offer.templates, discount: null, currency: "INR" });
    expect(message).toBe("Hi BrandBasket! I saw your ad on Instagram and I'm interested in your managed Ecommerce Store. Can you tell me more? Ref K7Q2MX");
    expect(campaignOffer(null, null, "USD")).toEqual({ terms: null, code: null, templates: null });
  });
});
