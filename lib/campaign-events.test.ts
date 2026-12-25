import { afterEach, describe, expect, it, vi } from "vitest";
import { campaignVisitorHash, isCountableVisit, sendCampaignEvent, visitEvent } from "./campaign-events";

const ENV = { url: "https://app.example.test", token: "t".repeat(32) };
const BROWSER = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

afterEach(() => vi.restoreAllMocks());

describe("campaignVisitorHash", () => {
  it("produces a 32-hex hash that is stable within an India day and changes across days, campaigns, IPs, browsers and tokens", () => {
    const now = new Date("2026-12-12T18:00:00Z"); // 23:30 IST on 2026-12-12
    const nextIndiaDay = new Date("2026-12-12T19:00:00Z"); // 00:30 IST on 2026-12-13
    const headers = new Headers({ "x-forwarded-for": "203.0.113.9, 70.41.3.18", "user-agent": BROWSER });
    const sameIp = new Headers({ "x-vercel-forwarded-for": "203.0.113.9", "user-agent": BROWSER });

    const first = campaignVisitorHash({ headers, env: ENV, code: "K7Q2MX", now });
    expect(first).toMatch(/^[0-9a-f]{32}$/);
    expect(campaignVisitorHash({ headers: sameIp, env: ENV, code: "K7Q2MX", now })).toBe(first);
    expect(campaignVisitorHash({ headers, env: ENV, code: "N3P4RS", now })).not.toBe(first);
    expect(campaignVisitorHash({ headers, env: ENV, code: "K7Q2MX", now: nextIndiaDay })).not.toBe(first);
    expect(campaignVisitorHash({ headers: new Headers({ "x-forwarded-for": "203.0.113.10", "user-agent": BROWSER }), env: ENV, code: "K7Q2MX", now })).not.toBe(first);
    expect(campaignVisitorHash({ headers: new Headers({ "x-forwarded-for": "203.0.113.9", "user-agent": "Other" }), env: ENV, code: "K7Q2MX", now })).not.toBe(first);
    expect(campaignVisitorHash({ headers, env: { ...ENV, token: "x".repeat(32) }, code: "K7Q2MX", now })).not.toBe(first);
  });

  it("returns undefined when neither client IP nor user agent is present", () => {
    expect(campaignVisitorHash({ headers: new Headers(), env: ENV, code: "K7Q2MX" })).toBeUndefined();
  });
});

describe("isCountableVisit", () => {
  it("counts a person's page view", () => {
    expect(isCountableVisit(new Headers({ "user-agent": BROWSER }))).toBe(true);
  });

  it("counts nothing for a bot or a prefetch", () => {
    expect(isCountableVisit(new Headers({ "user-agent": "Googlebot/2.1 (+http://www.google.com/bot.html)" }))).toBe(false);
    expect(isCountableVisit(new Headers({ "user-agent": "PerplexityBot/1.0" }))).toBe(false);
    expect(isCountableVisit(new Headers({ "user-agent": BROWSER, "sec-purpose": "prefetch" }))).toBe(false);
    expect(isCountableVisit(new Headers({ "user-agent": BROWSER, "sec-purpose": "prefetch;anonymous-client-ip" }))).toBe(false);
    expect(isCountableVisit(new Headers({ "user-agent": BROWSER, purpose: "prefetch" }))).toBe(false);
    expect(isCountableVisit(new Headers({ "user-agent": BROWSER, "next-router-prefetch": "1" }))).toBe(false);
  });
});

describe("visitEvent", () => {
  it("is a QR visit only for s=q", () => {
    expect(visitEvent("q")).toBe("qr_visit");
    for (const other of [undefined, "other", ["q"], ""]) expect(visitEvent(other)).toBe("visit");
  });
});

describe("sendCampaignEvent", () => {
  it("posts the code, event and hashed visitor for visits with headers, without sending raw IP or user agent", async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 204 }));
    const headers = new Headers({ "x-forwarded-for": "203.0.113.9", "user-agent": BROWSER });
    const now = new Date("2026-12-12T12:00:00Z");
    await sendCampaignEvent("K7Q2MX", "qr_visit", { env: ENV, fetcher, headers, now });
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://app.example.test/api/campaign-events");
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({ authorization: `Bearer ${ENV.token}` });
    const parsed = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(parsed).toEqual({ code: "K7Q2MX", event: "qr_visit", visitor: campaignVisitorHash({ headers, env: ENV, code: "K7Q2MX", now }) });
    expect(String(init.body)).not.toContain("203.0.113.9");
    expect(String(init.body)).not.toContain("iPhone");
  });

  it("omits visitor for click events even when headers are passed", async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 204 }));
    await sendCampaignEvent("K7Q2MX", "price_click", { env: ENV, fetcher, headers: new Headers({ "user-agent": BROWSER }) });
    const [, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({ code: "K7Q2MX", event: "price_click" });
  });

  it("never throws: not configured, refused, or unreachable", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const fetcher = vi.fn(async () => new Response(null, { status: 204 }));
    await expect(sendCampaignEvent("K7Q2MX", "visit", { env: null, fetcher })).resolves.toBeUndefined();
    expect(fetcher).not.toHaveBeenCalled();
    await expect(sendCampaignEvent("K7Q2MX", "visit", { env: ENV, fetcher: async () => new Response(null, { status: 401 }) })).resolves.toBeUndefined();
    await expect(sendCampaignEvent("K7Q2MX", "visit", { env: ENV, fetcher: async () => Promise.reject(new TypeError("down")) })).resolves.toBeUndefined();
  });
});
