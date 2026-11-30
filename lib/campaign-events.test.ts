import { afterEach, describe, expect, it, vi } from "vitest";
import { isCountableVisit, sendCampaignEvent, visitEvent } from "./campaign-events";

const ENV = { url: "https://app.example.test", token: "t".repeat(32) };
const BROWSER = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

afterEach(() => vi.restoreAllMocks());

describe("isCountableVisit", () => {
  it("counts a person's page view", () => {
    expect(isCountableVisit(new Headers({ "user-agent": BROWSER }))).toBe(true);
  });

  it("counts nothing for a bot or a prefetch", () => {
    expect(isCountableVisit(new Headers({ "user-agent": "Googlebot/2.1 (+http://www.google.com/bot.html)" }))).toBe(false);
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
  it("posts the code and event with the bearer token", async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 204 }));
    await sendCampaignEvent("K7Q2MX", "qr_visit", { env: ENV, fetcher });
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://app.example.test/api/campaign-events");
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({ authorization: `Bearer ${ENV.token}` });
    expect(JSON.parse(String(init.body))).toEqual({ code: "K7Q2MX", event: "qr_visit" });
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
