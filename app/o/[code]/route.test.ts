import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Campaign } from "@/lib/campaign";

const getCampaign = vi.hoisted(() => vi.fn<(code: string) => Promise<Campaign | null>>());
vi.mock("@/lib/campaign", () => ({ getCampaign }));

import { GET } from "./route";

const BASE: Campaign = { code: "K7Q2MX", type: "standee", offer: "store", state: "live", endsOn: null, whatsapp: { opener: "Hi", withDiscount: "Hi {discount}" }, terms: { INR: null, USD: null } };

const go = (code: string, search = ""): Promise<Response> => GET(new Request(`https://www.brandbasket.in/o/${code}${search}`), { params: Promise.resolve({ code }) });
const location = (response: Response): string => response.headers.get("location") ?? "";

beforeEach(() => getCampaign.mockReset());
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
});
