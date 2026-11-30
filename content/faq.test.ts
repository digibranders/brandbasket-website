// content/faq.test.ts
import { describe, expect, it } from "vitest";
import { CANCEL_ANSWER, PAYMENT_FAILURE } from "@/content/legal/cancellation";
import { CURRENCIES, formatMoney } from "@/lib/currency";
import { planPrice, siteBuildPrice } from "@/lib/pricing";
import { ecommerceFaqFor } from "./ecommerce";
import { FAQ_CHIP_LABEL, FAQ_QUICK, answerText, faqCountFor, faqItemsFor, faqLeaveFor, faqPlanFor, faqScopeFor, faqTopicsFor } from "./faq";

/** The words a dollar page must never print (e2e/currency.spec.ts uses the same pattern). */
const NO_TAX_TALK = /\bgst\b|\btax(es)?\b|incl\./i;

const everyText = (currency: (typeof CURRENCIES)[number]): string[] => {
  const topics = faqTopicsFor(currency).flatMap((topic) => topic.groups.flatMap((group) => group.questions.flatMap((item) => [item.q, answerText(item.a)])));
  const plan = faqPlanFor(currency);
  const scope = faqScopeFor(currency);
  const leave = faqLeaveFor(currency);
  return [
    ...topics,
    ...plan.rows.flatMap((row) => [row.label, row.build.figure, row.build.note, row.monthly.figure, row.monthly.note]),
    ...plan.facts.flatMap((fact) => [fact.title, fact.note]),
    plan.extra.rate,
    scope.includedNote,
    ...scope.included,
    ...scope.extra,
    leave.fee.figure,
    leave.fee.note,
    ...leave.facts.map((fact) => fact.body),
  ];
};

describe("the FAQ", () => {
  it("has 127 questions in rupees and drops the two GST ones in dollars", () => {
    expect(faqCountFor("INR")).toBe(127);
    expect(faqCountFor("USD")).toBe(125);
    expect(faqTopicsFor("INR")).toHaveLength(11);
  });

  describe.each(CURRENCIES)("the ecommerce store in %s", (currency) => {
    const store = faqTopicsFor(currency).find((topic) => topic.slug === "store");
    const text = (store?.groups ?? []).flatMap((group) => group.questions.flatMap((item) => [item.q, answerText(item.a)])).join(" ");

    it("is the second topic and holds twelve questions", () => {
      expect(faqTopicsFor(currency)[1]?.slug).toBe("store");
      expect(store?.count).toBe(12);
    });

    it("prints the store's build and monthly prices", () => {
      expect(text).toContain(formatMoney(siteBuildPrice("ecommerce", currency), currency));
      expect(text).toContain(formatMoney(planPrice("website", currency, "ecommerce"), currency));
    });

    it("asks every question the Ecommerce page asks, in the same words", () => {
      const asked = new Set(faqTopicsFor(currency).flatMap((topic) => topic.groups.flatMap((group) => group.questions.map((item) => `${item.q}|${answerText(item.a)}`))));
      for (const item of ecommerceFaqFor(currency)) expect(asked.has(`${item.q}|${item.a}`), item.q).toBe(true);
    });

    it("shows both kinds of website in the plans card", () => {
      const rows = faqPlanFor(currency).rows;
      expect(rows.map((row) => row.label)).toEqual(["Business website", "Ecommerce store"]);
      expect(rows[1]?.build.figure).toBe(formatMoney(siteBuildPrice("ecommerce", currency), currency));
      expect(rows[1]?.monthly.figure).toBe(formatMoney(planPrice("website", currency, "ecommerce"), currency));
    });
  });

  it("does not offer SEO as a separate service, which the pricing no longer sells", () => {
    const all = faqTopicsFor("INR").flatMap((topic) => topic.groups.flatMap((group) => group.questions));
    for (const id of ["6-10", "6-13", "6-15", "6-17"]) expect(all.some((item) => item.id === id), id).toBe(false);
    expect(faqScopeFor("INR").extra.join(" ")).not.toMatch(/\bSEO\b/);
  });

  it("asks about UPI in rupees and about cards in dollars", () => {
    const questions = (currency: (typeof CURRENCIES)[number]): string[] => faqTopicsFor(currency).flatMap((topic) => topic.groups.flatMap((group) => group.questions.map((item) => item.q)));
    expect(questions("INR")).toContain("Can I accept UPI or cash on delivery?");
    expect(questions("USD")).toContain("Can I accept cards or cash on delivery?");
    expect(questions("USD").join(" ")).not.toMatch(/upi/i);
  });

  it("no longer says an online shop or a payment gateway is not offered", () => {
    const all = faqTopicsFor("INR").flatMap((topic) => topic.groups.flatMap((group) => group.questions));
    for (const id of ["8-1", "8-9", "8-10", "8-12"]) {
      const item = all.find((question) => question.id === id);
      expect(answerText(item?.a ?? ""), id).toMatch(/ecommerce store/i);
    }
  });

  it.each(CURRENCIES)("gives every %s question a unique id, text and answer", (currency) => {
    const items = faqTopicsFor(currency).flatMap((topic) => topic.groups.flatMap((group) => group.questions));
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
    expect(new Set(items.map((item) => item.q)).size).toBe(items.length);
    for (const item of items) {
      expect(item.q.trim(), item.id).not.toBe("");
      expect(answerText(item.a).trim(), item.id).not.toBe("");
      if (item.chip !== undefined) expect(Object.keys(FAQ_CHIP_LABEL), item.id).toContain(item.chip);
    }
    expect(faqItemsFor(currency)).toHaveLength(items.length);
  });

  it.each(CURRENCIES)("leaves no unfilled {token} in %s copy", (currency) => {
    for (const text of everyText(currency)) expect(text).not.toMatch(/[{}]/);
  });

  it("opens a real question from every quick link", () => {
    const ids = new Set(faqTopicsFor("INR").flatMap((topic) => topic.groups.flatMap((group) => group.questions.map((item) => item.id))));
    for (const link of FAQ_QUICK) expect(ids.has(link.id), link.id).toBe(true);
  });

  it("never mentions GST or tax in dollars, and never prints a rupee sign there", () => {
    for (const text of everyText("USD")) {
      expect(text).not.toMatch(NO_TAX_TALK);
      expect(text).not.toContain("₹");
    }
  });

  it("never prints a dollar sign in rupees", () => {
    for (const text of everyText("INR")) expect(text).not.toContain("$");
  });

  it("uses the approved cancellation and payment wording, so the page never contradicts the terms", () => {
    const answers = faqTopicsFor("INR").flatMap((topic) => topic.groups.flatMap((group) => group.questions.map((item) => answerText(item.a))));
    expect(answers).toContain(CANCEL_ANSWER);
    expect(answers).toContain(PAYMENT_FAILURE);
  });

  it("prints the source-code fee in rupees and says we confirm it first in dollars", () => {
    expect(faqLeaveFor("INR").fee.figure).toBe("₹15,000");
    expect(faqLeaveFor("USD").fee.note).toContain("We confirm the amount");
  });
});
