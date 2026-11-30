import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { issueFormToken } from "@/lib/security/honeypot";
import { resetRateLimits } from "@/lib/security/rateLimit";
import { GET, POST } from "./route";

// `after` only runs inside a Next request; here the callbacks are kept so a test can run them once the reply is in hand.
const afterCallbacks = vi.hoisted<Array<() => unknown>>(() => []);
const afterOutsideRequest = vi.hoisted(() => ({ value: false }));
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (callback: () => unknown): void => {
    if (afterOutsideRequest.value) throw new Error("`after` was called outside a request scope");
    afterCallbacks.push(callback);
  },
}));

const address = "https://brandbasket.in/api/ecommerce-campaign/booking";
const start = "2026-12-03T05:30:00.000Z";
const attendee = { name: "Sample Merchant", email: "merchant@example.com", timeZone: "Asia/Kolkata" };

beforeEach(() => {
  afterCallbacks.length = 0;
  afterOutsideRequest.value = false;
  resetRateLimits();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-28T00:00:00Z"));
  vi.stubEnv("CALCOM_ECOMMERCE_EVENT_TYPE_ID", "123");
  vi.stubEnv("CALCOM_API_KEY", "");
  vi.stubEnv("FORM_SECRET", "test-form-secret".repeat(3));
  vi.stubEnv("BREVO_API_KEY", "test-key");
  vi.stubEnv("CONTACT_INBOX", "hello@example.com");
  vi.stubEnv("MAIL_SENDER", "hello@example.com");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function book(fields: Record<string, unknown> = {}): Request {
  const formToken = issueFormToken();
  vi.advanceTimersByTime(2000);
  return new Request(address, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ start, ...attendee, source: "instagram", testimonialOptIn: true, formToken, ...fields }),
  });
}

describe("Ecommerce campaign calendar", () => {
  it("uses the configured event and returns time slots in the visitor's zone", async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json({ data: { "2026-12-03": [{ start }] } }));
    vi.stubGlobal("fetch", fetcher);
    const response = await GET(new Request(address + "?timeZone=Asia%2FKolkata"));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ days: [{ date: "2026-12-03", times: [start] }] });
    expect(fetcher.mock.calls[0]?.[0].toString()).toContain("eventTypeId=123");
  });

  it("sends a booking with the normalized source and opt-in in Cal.com metadata", async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json({ data: { uid: "booking-one", start, status: "accepted" } }, { status: 201 }));
    vi.stubGlobal("fetch", fetcher);
    const response = await POST(book({ eventTypeId: 456 }));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ start, status: "accepted" });
    expect(JSON.parse(fetcher.mock.calls[0]?.[1].body)).toMatchObject({
      eventTypeId: 123, attendee, metadata: { source: "instagram", testimonialOptIn: "true" },
    });
  });

  it("rejects an invalid zone and never claims a taken slot was booked", async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json({ error: { message: "Slot unavailable" } }, { status: 409 }));
    vi.stubGlobal("fetch", fetcher);
    expect((await POST(book({ timeZone: "Not/AZone" }))).status).toBe(400);
    expect(fetcher).not.toHaveBeenCalled();
    expect((await POST(book())).status).toBe(409);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("rejects booking submissions that bypass the public form protection", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    expect((await POST(book({ formToken: null }))).status).toBe(400);
    expect((await POST(book({ company_website: "bot.example.com" }))).status).toBe(400);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("reports missing configuration before reaching Cal.com", async () => {
    vi.stubEnv("CALCOM_ECOMMERCE_EVENT_TYPE_ID", "");
    expect((await GET(new Request(address + "?timeZone=UTC"))).status).toBe(503);
  });
});

describe("Ecommerce campaign booking sends a lead to the platform", () => {
  const PLATFORM = "https://app.example.test";
  const confirmed = Response.json({ data: { uid: "booking-one", start, status: "accepted" } }, { status: 201 });
  /** Cal.com answers its own calls; the platform answers `platformAnswer`. */
  function stubFetch(platformAnswer: () => Response | Promise<Response>): ReturnType<typeof vi.fn> {
    const fetcher = vi.fn((url: string | URL) => (url.toString().startsWith(PLATFORM) ? platformAnswer() : Promise.resolve(confirmed.clone())));
    vi.stubGlobal("fetch", fetcher);
    return fetcher;
  }
  const platformCalls = (fetcher: ReturnType<typeof vi.fn>): Array<[string, RequestInit]> => fetcher.mock.calls.filter((call) => String(call[0]).startsWith(PLATFORM)) as Array<[string, RequestInit]>;
  async function runAfter(): Promise<void> {
    await Promise.all(afterCallbacks.map((callback) => callback()));
  }

  beforeEach(() => {
    vi.stubEnv("PLATFORM_LEADS_URL", PLATFORM);
    vi.stubEnv("LEADS_API_TOKEN", "t".repeat(32));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("sends a campaign_booking lead after the reply, with the normalised code and the confirmed start", async () => {
    const fetcher = stubFetch(() => new Response("{}", { status: 200 }));
    const response = await POST(book({ campaign: "k7q-2mx" }));
    expect(response.status).toBe(201);
    expect(platformCalls(fetcher)).toHaveLength(0);
    await runAfter();
    const [[url, init]] = platformCalls(fetcher);
    expect(url).toBe(`${PLATFORM}/api/leads`);
    expect(new Headers(init.headers).get("authorization")).toBe(`Bearer ${"t".repeat(32)}`);
    expect(JSON.parse(String(init.body))).toMatchObject({ kind: "campaign_booking", name: attendee.name, email: attendee.email, start, testimonialOptIn: true, campaign: "K7Q2MX", noticeVersion: expect.any(String), clientIp: expect.any(String) });
  });

  it("sends the lead for a booking with no code or an unknown-looking one, leaving the campaign out", async () => {
    const fetcher = stubFetch(() => new Response("{}", { status: 200 }));
    await POST(book());
    await POST(book({ campaign: "hello" }));
    await runAfter();
    const bodies = platformCalls(fetcher).map(([, init]) => JSON.parse(String(init.body)) as Record<string, unknown>);
    expect(bodies).toHaveLength(2);
    for (const body of bodies) expect(body).not.toHaveProperty("campaign");
  });

  it("keeps the booking when the platform refuses or cannot be reached, logging nothing personal", async () => {
    const refused = stubFetch(() => new Response("no", { status: 500 }));
    expect((await POST(book())).status).toBe(201);
    await expect(runAfter()).resolves.toBeUndefined();
    expect(platformCalls(refused)).toHaveLength(1);
    afterCallbacks.length = 0;
    stubFetch(() => Promise.reject(new TypeError("fetch failed")));
    expect((await POST(book())).status).toBe(201);
    await expect(runAfter()).resolves.toBeUndefined();
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain(attendee.email);
  });

  it("keeps the booking when the lead cannot even be scheduled", async () => {
    stubFetch(() => new Response("{}", { status: 200 }));
    afterOutsideRequest.value = true;
    expect((await POST(book())).status).toBe(201);
  });

  it("sends no lead when the platform is not configured, the slot was taken, or the visitor gave no email", async () => {
    vi.stubEnv("PLATFORM_LEADS_URL", "");
    vi.stubEnv("LEADS_API_TOKEN", "");
    const unconfigured = stubFetch(() => new Response("{}", { status: 200 }));
    expect((await POST(book())).status).toBe(201);
    await runAfter();
    expect(platformCalls(unconfigured)).toHaveLength(0);

    vi.stubEnv("PLATFORM_LEADS_URL", PLATFORM);
    vi.stubEnv("LEADS_API_TOKEN", "t".repeat(32));
    const taken = vi.fn().mockResolvedValue(Response.json({ error: { message: "Slot unavailable" } }, { status: 409 }));
    vi.stubGlobal("fetch", taken);
    expect((await POST(book())).status).toBe(409);
    expect((await POST(book({ email: undefined }))).status).toBe(400);
    await runAfter();
    expect(afterCallbacks).toHaveLength(0);
    expect(taken).toHaveBeenCalledTimes(1);
  });

  it("sends no lead for a booking the rate limit refused", async () => {
    stubFetch(() => new Response("{}", { status: 200 }));
    for (let attempt = 0; attempt < 5; attempt += 1) await POST(book());
    afterCallbacks.length = 0;
    expect((await POST(book())).status).toBe(429);
    expect(afterCallbacks).toHaveLength(0);
  });
});
