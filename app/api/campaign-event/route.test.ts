import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimits } from "@/lib/security/rateLimit";

const send = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock("@/lib/campaign-events", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/campaign-events")>()), sendCampaignEvent: send }));

import { POST } from "./route";

const post = (body: unknown, ip = "203.0.113.9"): Request =>
  new Request("http://localhost/api/campaign-event", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": ip }, body: typeof body === "string" ? body : JSON.stringify(body) });

beforeEach(() => {
  resetRateLimits();
  send.mockClear();
});
afterEach(() => vi.restoreAllMocks());

describe("POST /api/campaign-event", () => {
  it("forwards a click event for a valid code, normalised, and answers 204", async () => {
    for (const event of ["price_click", "whatsapp_click", "booking_start"]) {
      const response = await POST(post({ code: "k7q-2mx", event }));
      expect(response.status).toBe(204);
      expect(send).toHaveBeenLastCalledWith("K7Q2MX", event);
    }
  });

  it("rejects a bad code, a bad event, a visit event and a body that is not JSON", async () => {
    for (const body of [{ code: "K7Q2M0", event: "price_click" }, { code: "K7Q2MX", event: "nope" }, { code: "K7Q2MX", event: "visit" }, { code: "K7Q2MX", event: "qr_visit" }, { code: "K7Q2MX" }, "not json", "[]"]) {
      expect((await POST(post(body))).status).toBe(400);
    }
    expect(send).not.toHaveBeenCalled();
  });

  it("refuses a large body", async () => {
    expect((await POST(post({ code: "K7Q2MX", event: "price_click", pad: "x".repeat(2000) }))).status).toBe(413);
  });

  it("rate limits one client but not another", async () => {
    for (let i = 0; i < 60; i += 1) expect((await POST(post({ code: "K7Q2MX", event: "price_click" }))).status).toBe(204);
    const blocked = await POST(post({ code: "K7Q2MX", event: "price_click" }));
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("retry-after")).not.toBeNull();
    expect((await POST(post({ code: "K7Q2MX", event: "price_click" }, "198.51.100.4"))).status).toBe(204);
    expect(send).toHaveBeenCalledTimes(61);
  });
});
