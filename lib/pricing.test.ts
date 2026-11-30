// lib/pricing.test.ts
import { describe, expect, it } from "vitest";
import { CURRENCIES, type Currency, formatMoney } from "./currency";
import {
  basketPlans,
  type BasketPick,
  domainCostRange,
  extrasFor,
  GST_LABEL,
  GST_RATE,
  monitoringPrice,
  monthlyTotal,
  PLAN_IDS,
  planPrice,
  samePick,
  siteBuildPrice,
  sourceTransferFee,
} from "./pricing";

const pick = (website: boolean, social: boolean, ads: boolean): BasketPick => ({ website, social, ads });

describe("plans", () => {
  it("prices every plan the same (owner, 2026-11-30: 4,999 rupees or $79)", () => {
    expect(PLAN_IDS.map((id) => planPrice(id, "INR"))).toEqual([4999, 4999, 4999]);
    expect(PLAN_IDS.map((id) => planPrice(id, "USD"))).toEqual([79, 79, 79]);
  });

  it.each(CURRENCIES)("keeps %s prices in whole units", (currency) => {
    for (const id of PLAN_IDS) expect(Number.isInteger(planPrice(id, currency))).toBe(true);
  });

  it("lists every plan, each sold on its own", () => {
    expect(PLAN_IDS).toEqual(["website", "social", "ads"]);
  });

  it("charges extras in each currency (owner, 2026-10-27 for dollars)", () => {
    expect(extrasFor("INR")).toEqual({ hour: 500, reel: 500, adBudgetCap: 10000 });
    expect(extrasFor("USD")).toEqual({ hour: 10, reel: 10, adBudgetCap: 120 });
  });
});

describe("website prices by kind", () => {
  it("holds the build prices by kind (owner, 2026-11-27)", () => {
    expect(siteBuildPrice("b2b", "INR")).toBe(35000);
    expect(siteBuildPrice("ecommerce", "INR")).toBe(65000);
    expect(siteBuildPrice("b2b", "USD")).toBe(1200);
    expect(siteBuildPrice("ecommerce", "USD")).toBe(4500);
  });
  it("prices the website plan by kind and leaves the other plans alone", () => {
    expect(planPrice("website", "INR")).toBe(4999);
    expect(planPrice("website", "INR", "ecommerce")).toBe(5999);
    expect(planPrice("website", "USD", "ecommerce")).toBe(120);
    expect(planPrice("social", "INR", "ecommerce")).toBe(4999);
    expect(planPrice("ads", "USD", "ecommerce")).toBe(79);
  });
  it("totals the basket with the ecommerce website price", () => {
    expect(monthlyTotal(pick(true, true, false), "INR", false, "ecommerce")).toBe(5999 + 4999);
    expect(monthlyTotal(pick(false, true, false), "INR", false, "ecommerce")).toBe(4999);
  });
});

describe("samePick", () => {
  it("compares baskets by value", () => {
    expect(samePick(pick(true, false, false), { website: true, social: false, ads: false })).toBe(true);
    expect(samePick(pick(true, false, false), pick(true, true, false))).toBe(false);
  });
});

describe("baskets", () => {
  // Every rupee price includes 18% GST (owner, 2026-10-26); dollar prices carry no tax. A basket costs the plans added up:
  // there are no package discounts and no ad money (owner, 2026-11-11).
  const CASES: readonly (readonly [Currency, BasketPick, number])[] = [
    ["INR", pick(true, false, false), 4999],
    ["INR", pick(false, true, false), 4999],
    ["INR", pick(false, false, true), 4999],
    ["INR", pick(true, true, false), 9998],
    ["INR", pick(true, false, true), 9998],
    ["INR", pick(false, true, true), 9998],
    ["INR", pick(true, true, true), 14997],
    ["USD", pick(true, false, false), 79],
    ["USD", pick(false, true, false), 79],
    ["USD", pick(false, false, true), 79],
    ["USD", pick(true, true, false), 158],
    ["USD", pick(true, false, true), 158],
    ["USD", pick(false, true, true), 158],
    ["USD", pick(true, true, true), 237],
  ];

  it.each(CASES)("prices %s %o at the plans added up", (currency, basket, total) => {
    expect(monthlyTotal(basket, currency, false)).toBe(total);
  });

  it("gives an empty basket no price", () => {
    expect(monthlyTotal(pick(false, false, false), "INR", false)).toBe(0);
  });

  it("lists plans in catalogue order", () => {
    expect(basketPlans(pick(false, true, true)).map((p) => p.id)).toEqual(["social", "ads"]);
  });
});

describe("offers", () => {
  it("has no package discounts, package prices or ad credit", async () => {
    const pricing = await import("./pricing");
    for (const name of ["PACKAGES", "packageFor", "packageTotal", "packageSaving", "adCreditFor", "nextPlanToAdd"]) expect(pricing).not.toHaveProperty(name);
  });
  it("adds monitoring to the total whenever it is added, beside any number of plans (owner, 2026-11-27)", () => {
    expect(monthlyTotal(pick(true, true, false), "INR", true)).toBe(9998 + 6000);
    expect(monthlyTotal(pick(true, false, false), "USD", true)).toBe(79 + 99);
    expect(monthlyTotal(pick(true, true, true), "INR", true)).toBe(14997 + 6000);
    expect(monthlyTotal(pick(true, true, true), "INR", false)).toBe(14997);
  });
  it("prices monitoring at 6,000 rupees or $99 (owner, 2026-11-11)", () => {
    expect(monitoringPrice("INR")).toBe(6000);
    expect(monitoringPrice("USD")).toBe(99);
  });
});

describe("GST", () => {
  it("is 18%, already inside every rupee price", () => {
    expect(GST_RATE).toBe(0.18);
    expect(GST_LABEL).toBe("18%");
  });
});

describe("formatMoney", () => {
  it("uses Indian digit grouping for rupees", () => {
    expect(formatMoney(3000, "INR")).toBe("₹3,000");
    expect(formatMoney(47200, "INR")).toBe("₹47,200");
    expect(formatMoney(120000, "INR")).toBe("₹1,20,000");
  });

  it("prints dollars with a dollar sign and thousands commas", () => {
    expect(formatMoney(59, "USD")).toBe("$59");
    expect(formatMoney(1200, "USD")).toBe("$1,200");
    expect(formatMoney(0, "USD")).toBe("$0");
  });

  it("prints amounts with minor units to exactly two decimals", () => {
    expect(formatMoney(3538.82, "INR")).toBe("₹3,538.82");
    expect(formatMoney(3538.8, "INR")).toBe("₹3,538.80");
    expect(formatMoney(64.5, "USD")).toBe("$64.50");
  });
});

describe("source transfer and domain estimates", () => {
  it("are set for rupees only, so dollar pages print no invented figure", () => {
    expect(sourceTransferFee("INR")).toBe(15000);
    expect(sourceTransferFee("USD")).toBeNull();
    expect(domainCostRange("INR")).toEqual({ low: 1000, high: 10000 });
    expect(domainCostRange("USD")).toBeNull();
  });
});
