import { describe, expect, it } from "vitest";
import { ECOMMERCE_INCLUDES, ECOMMERCE_MODULE_COUNT, ECOMMERCE_MODULE_GROUPS, ECOMMERCE_PRICE, ECOMMERCE_SAMPLE_STORE, moduleCopy } from "./ecommerce";

describe("the ecommerce store's modules", () => {
  it("lists 46 modules in four groups: the brochure's, without Marketing and sales and with its overlaps merged", () => {
    expect(ECOMMERCE_MODULE_GROUPS.map((group) => [group.id, group.modules.length])).toEqual([["storefront", 13], ["admin", 15], ["payments", 9], ["security", 9]]);
    expect(ECOMMERCE_MODULE_COUNT).toBe(46);
    expect(ECOMMERCE_INCLUDES.lede).toMatch(/^46 modules\./);
  });

  it("names each module once across the groups", () => {
    const names = ECOMMERCE_MODULE_GROUPS.flatMap((group) => group.modules.map((module) => module.name));
    expect(new Set(names).size).toBe(names.length);
  });

  it("never mentions GST, tax or India-only payment methods on a dollar page", () => {
    // The first three are the words e2e/currency.spec.ts bans on every dollar page.
    const banned = /\bgst\b|\btax(es)?\b|incl\.|\bupi\b|\bcod\b/i;
    const dollars = ECOMMERCE_MODULE_GROUPS.flatMap((group) => group.modules.map((module) => moduleCopy(module, "USD"))).map((copy) => `${copy.name} ${copy.detail}`).join(" ");
    expect(dollars).not.toMatch(banned);
    expect(ECOMMERCE_PRICE.runPill.USD).not.toMatch(banned);
    expect(ECOMMERCE_SAMPLE_STORE.suffix.USD).toBe(".com");
    expect(moduleCopy({ name: "Tax Management", detail: "GST configuration and tax calculations", nameUsd: "Regional Rates", detailUsd: "Rates" }, "INR")).toEqual({ name: "Tax Management", detail: "GST configuration and tax calculations" });
  });

  it("prices every sample product in both currencies", () => {
    for (const product of ECOMMERCE_SAMPLE_STORE.products) expect(product.price.INR > 0 && product.price.USD > 0).toBe(true);
  });
});
