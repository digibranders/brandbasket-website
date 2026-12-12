import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Campaign } from "@/lib/campaign";

const getCampaign = vi.hoisted(() => vi.fn<(code: string) => Promise<Campaign | null>>());
vi.mock("@/lib/campaign", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/campaign")>()), getCampaign }));
// `after` only runs inside a request: here it runs at once, so the count can be read.
vi.mock("next/server", async (importOriginal) => ({ ...(await importOriginal<typeof import("next/server")>()), after: (task: () => unknown) => void task() }));
const sendCampaignEvent = vi.hoisted(() => vi.fn<(code: string, event: string) => Promise<void>>(async () => undefined));
vi.mock("@/lib/campaign-events", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/campaign-events")>()), sendCampaignEvent }));

import { GET } from "./route";

const BASE: Campaign = { code: "K7Q2MX", type: "standee", offer: "store", destination: "offer_page", state: "live", endsOn: null, whatsapp: { opener: "Hi", withDiscount: "Hi {discount}" }, terms: { INR: null, USD: null } };

const go = (code: string, search = "", headers: Record<string, string> = {}): Promise<Response> => GET(new Request(`https://www.brandbasket.in/o/${code}${search}`, { headers }), { params: Promise.resolve({ code }) });
const location = (response: Response): string => response.headers.get("location") ?? "";

beforeEach(() => {
  getCampaign.mockReset();
  sendCampaignEvent.mockClear();
});
afterEach(() => vi.restoreAllMocks());

describe("GET /o/[code]", () => {
  it("redirects a known code to the offer page with the type's tags", async () => {
    getCampaign.mockResolvedValue(BASE);
    const response = await go("K7Q2MX");
    expect(response.status).toBe(307);
    expect(location(response)).toBe("/ecommerce-store-offer?c=K7Q2MX&utm_source=print&utm_medium=qr&utm_campaign=K7Q2MX");
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("uses the tags of each type, and the other row for a type it does not know", async () => {
    getCampaign.mockResolvedValue({ ...BASE, type: "ad" });
    expect(location(await go("K7Q2MX"))).toContain("utm_source=instagram&utm_medium=paid_social");
    getCampaign.mockResolvedValue({ ...BASE, type: "billboard" });
    expect(location(await go("K7Q2MX"))).toContain("utm_source=other&utm_medium=link");
  });

  it("keeps the code of an ended campaign (the page shows the standard price)", async () => {
    getCampaign.mockResolvedValue({ ...BASE, state: "ended" });
    expect(location(await go("K7Q2MX"))).toContain("c=K7Q2MX");
  });

  it("reads the code in lower case, with a hyphen", async () => {
    getCampaign.mockResolvedValue(BASE);
    await go("k7q-2mx");
    expect(getCampaign).toHaveBeenCalledWith("K7Q2MX");
  });

  it("passes s=q through, and ignores any other s", async () => {
    getCampaign.mockResolvedValue(BASE);
    expect(location(await go("K7Q2MX", "?s=q"))).toBe("/ecommerce-store-offer?c=K7Q2MX&s=q&utm_source=print&utm_medium=qr&utm_campaign=K7Q2MX");
    expect(location(await go("K7Q2MX", "?s=other"))).not.toContain("s=");
    expect(location(await go("K7Q2MX", "?s=Q"))).not.toContain("s=");
  });

  it("sends an unknown code, or a platform that does not answer, to the page with no code", async () => {
    getCampaign.mockResolvedValue(null);
    const response = await go("ZZZZZZ", "?s=q");
    expect(response.status).toBe(307);
    expect(location(response)).toBe("/ecommerce-store-offer");
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });

  it("never asks the platform about a code that fails the pattern", async () => {
    expect(location(await go("K7Q2M0"))).toBe("/ecommerce-store-offer");
    expect(getCampaign).not.toHaveBeenCalled();
  });

  describe("a campaign that opens WhatsApp", () => {
    const CHAT: Campaign = { ...BASE, destination: "whatsapp", whatsapp: { opener: "Hi! I saw your standee. Ref K7Q2MX", withDiscount: "Hi! I saw your standee with the {discount} off. Ref K7Q2MX" }, terms: { INR: { campaign: 20000, testimonial: 10000, monthly: null }, USD: null } };
    const message = (response: Response): string => new URL(location(response)).searchParams.get("text") ?? "";

    it("goes straight to the chat with the message typed and the code at the end, and counts the scan", async () => {
      getCampaign.mockResolvedValue(CHAT);
      const response = await go("K7Q2MX", "?s=q", { "x-vercel-ip-country": "IN", "user-agent": "Mozilla/5.0 (iPhone)" });
      expect(response.status).toBe(307);
      expect(location(response)).toMatch(/^https:\/\/wa\.me\/918668610953\?text=/);
      expect(message(response)).toBe("Hi! I saw your standee with the ₹20,000 off. Ref K7Q2MX");
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(sendCampaignEvent).toHaveBeenCalledWith("K7Q2MX", "qr_visit", { headers: expect.any(Headers) });
    });

    it("uses the plain message for a visitor whose currency has no offer, and for a campaign that is not live", async () => {
      getCampaign.mockResolvedValue(CHAT);
      expect(message(await go("K7Q2MX", "", { "x-vercel-ip-country": "US" }))).toBe("Hi! I saw your standee. Ref K7Q2MX");
      getCampaign.mockResolvedValue({ ...CHAT, state: "ended" });
      expect(message(await go("K7Q2MX", "", { "x-vercel-ip-country": "IN" }))).toBe("Hi! I saw your standee. Ref K7Q2MX");
    });

    it("does not count a crawler or a prefetch, but still redirects them", async () => {
      getCampaign.mockResolvedValue(CHAT);
      expect(location(await go("K7Q2MX", "", { "user-agent": "Googlebot/2.1" }))).toContain("wa.me");
      expect(location(await go("K7Q2MX", "", { "sec-purpose": "prefetch" }))).toContain("wa.me");
      expect(sendCampaignEvent).not.toHaveBeenCalled();
    });

    it("counts a plain visit when the link was not the QR one", async () => {
      getCampaign.mockResolvedValue(CHAT);
      await go("K7Q2MX", "", { "user-agent": "Mozilla/5.0 (iPhone)" });
      expect(sendCampaignEvent).toHaveBeenCalledWith("K7Q2MX", "visit", { headers: expect.any(Headers) });
    });

    it("an unknown destination from the platform is the offer page", async () => {
      getCampaign.mockResolvedValue({ ...BASE, destination: "somewhere_new" });
      expect(location(await go("K7Q2MX"))).toContain("/ecommerce-store-offer");
    });
  });

  describe("a campaign that opens another site page", () => {
    it.each([
      ["ecommerce_page", "/services/ecommerce-website"],
      ["pricing_page", "/pricing"],
      ["home_page", "/"],
    ])("sends %s to %s with the code and the tags, and counts the visit itself", async (destination, path) => {
      getCampaign.mockResolvedValue({ ...BASE, destination });
      const response = await go("K7Q2MX", "?s=q", { "user-agent": "Mozilla/5.0 (iPhone)" });
      expect(location(response)).toBe(`${path}?c=K7Q2MX&s=q&utm_source=print&utm_medium=qr&utm_campaign=K7Q2MX`);
      expect(sendCampaignEvent).toHaveBeenCalledWith("K7Q2MX", "qr_visit", { headers: expect.any(Headers) });
    });

    it("does not count the offer page here (the page counts its own), nor a crawler", async () => {
      getCampaign.mockResolvedValue(BASE);
      await go("K7Q2MX", "", { "user-agent": "Mozilla/5.0 (iPhone)" });
      expect(sendCampaignEvent).not.toHaveBeenCalled();
      getCampaign.mockResolvedValue({ ...BASE, destination: "pricing_page" });
      await go("K7Q2MX", "", { "user-agent": "Googlebot/2.1" });
      expect(sendCampaignEvent).not.toHaveBeenCalled();
    });
  });
});
