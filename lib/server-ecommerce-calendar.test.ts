import { afterEach, describe, expect, it, vi } from "vitest";
import { bookCampaignCall, bookingRequest } from "./server-ecommerce-calendar";

const START = "2030-01-01T10:00:00.000Z";
const BASE = { name: "Asha", email: "asha@example.com", timeZone: "Asia/Kolkata", start: START, source: null, testimonialOptIn: false };

async function metadataSent(campaign: string | null | undefined): Promise<Record<string, unknown>> {
  const fetcher = vi.fn(async () => Response.json({ data: { start: START, status: "accepted" } }, { status: 201 }));
  vi.stubGlobal("fetch", fetcher);
  await bookCampaignCall(1, bookingRequest.parse({ ...BASE, campaign }));
  const init = (fetcher.mock.calls[0] as unknown as [string, RequestInit])[1];
  return (JSON.parse(String(init.body)) as { metadata: Record<string, unknown> }).metadata;
}

afterEach(() => vi.unstubAllGlobals());

describe("booking metadata", () => {
  it("carries a valid campaign code, normalised", async () => {
    expect(await metadataSent("k7q-2mx")).toMatchObject({ campaign: "K7Q2MX", source: "direct" });
  });

  it("leaves the campaign out when there is none or it is not a code", async () => {
    expect(await metadataSent(null)).not.toHaveProperty("campaign");
    expect(await metadataSent(undefined)).not.toHaveProperty("campaign");
    expect(await metadataSent("not a code")).not.toHaveProperty("campaign");
  });
});
