// e2e/campaign.spec.ts: the campaign flow (plan 67): /o/CODE, the offer page's price and WhatsApp text, the counts, and the code on forms.
// The platform is e2e/platform-fixture-server.mjs, started by playwright.config.ts; it records what the site sends it.
import { expect, type Page, test } from "@playwright/test";
import { CONTACT_FORM_COPY, CONTACT_LABELS } from "@/content/contact";
import { ECOMMERCE_CAMPAIGN_PATH } from "@/content/ecommerce-campaign";
import { formatMoney } from "@/lib/currency";
import { businessDetails } from "@/lib/site-config";
import { CODES } from "./campaign-codes.mjs";

const PLATFORM = `http://localhost:${process.env.PLATFORM_FIXTURE_PORT ?? 4020}`;
const OFFER = ECOMMERCE_CAMPAIGN_PATH;
const COUNTRY = "x-vercel-ip-country";
/** Words a dollar page must never print (the same rule as e2e/currency.spec.ts), and UPI, which is a rupee payment. */
const NO_TAX_TALK = /\bgst\b|\btax(es)?\b|incl\.|\bupi\b/i;
const BOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
/** The stand-in's amounts (whole units): the live campaign, and the site's standard ecommerce build prices. */
const LIVE = { INR: { campaign: 20000, testimonial: 10000, list: 65000 }, USD: { campaign: 500, testimonial: 250, list: 4500 } } as const;
const money = formatMoney;

interface Records {
  readonly events: ReadonlyArray<{ readonly code: string; readonly event: string }>;
  readonly leads: readonly unknown[];
}

// The stand-in's records are shared, so tests in this file must run serially to avoid racing on /__test/records.
test.describe.configure({ mode: "serial" });
test.beforeEach(async ({ request }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Server side flow: the desktop project covers it.");
  await request.delete(`${PLATFORM}/__test/records`);
});

const records = async (page: Page): Promise<Records> => (await page.request.get(`${PLATFORM}/__test/records`)).json() as Promise<Records>;
const events = (page: Page) => async (): Promise<Records["events"]> => (await records(page)).events;
const sheet = (page: Page) => page.locator(".store-campaign-price-sheet");

/** The WhatsApp message in each of the offer's own WhatsApp buttons (the hero, the price and the closing band carry the same one). The site's chat icon sits outside the offer. */
async function whatsappMessages(page: Page): Promise<string[]> {
  const hrefs = await page.locator(`.store-campaign a[href^="${businessDetails.whatsappHref}?text="]`).evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
  return hrefs.map((href) => new URL(href).searchParams.get("text") ?? "");
}

/** A WhatsApp click opens wa.me in a new tab; the tests never leave the machine. */
async function keepWhatsAppLocal(page: Page): Promise<void> {
  await page.context().route(/^https:\/\/wa\.me\//, (route) => route.fulfill({ contentType: "text/html", body: "<title>WhatsApp</title>" }));
}

test.describe("/o/CODE", () => {
  test("sends a known code to the offer page with the code and the campaign's tags", async ({ request }) => {
    const response = await request.get("/o/k7q-2mx", { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    const location = new URL(response.headers().location ?? "", "http://localhost");
    expect(location.pathname).toBe(OFFER);
    expect(Object.fromEntries(location.searchParams)).toEqual({ c: CODES.LIVE, utm_source: "print", utm_medium: "qr", utm_campaign: CODES.LIVE });
    expect(response.headers()["x-robots-tag"]).toContain("noindex");
    expect(response.headers()["cache-control"]).toBe("no-store");
  });

  test("passes the QR marker on as s=q", async ({ request }) => {
    const response = await request.get(`/o/${CODES.LIVE}?s=q`, { maxRedirects: 0 });
    expect(new URL(response.headers().location ?? "", "http://localhost").searchParams.get("s")).toBe("q");
  });

  test("keeps the code of a paused or ended campaign", async ({ request }) => {
    for (const code of [CODES.PAUSED, CODES.ENDED]) {
      const response = await request.get(`/o/${code}`, { maxRedirects: 0 });
      expect(new URL(response.headers().location ?? "", "http://localhost").searchParams.get("c")).toBe(code);
    }
  });

  test("sends an unknown, a malformed or a down campaign to the offer page with no code", async ({ request }) => {
    for (const code of ["V9V9V9", "K7Q2M0", "x", CODES.DOWN]) {
      const response = await request.get(`/o/${code}`, { maxRedirects: 0 });
      expect(response.status()).toBe(307);
      expect(response.headers().location).toBe(OFFER);
    }
  });

  test("a WhatsApp campaign goes straight to the chat with the code in the message, and the scan is counted", async ({ request, page }) => {
    const response = await request.get(`/o/${CODES.WHATSAPP}?s=q`, { maxRedirects: 0, headers: { "x-vercel-ip-country": "IN" } });
    expect(response.status()).toBe(307);
    const chat = new URL(response.headers().location ?? "");
    expect(chat.origin + chat.pathname).toBe("https://wa.me/918668610953");
    expect(chat.searchParams.get("text")).toMatch(new RegExp(`with the ₹20,000 off\\. Can you tell me more\\? Ref ${CODES.WHATSAPP}$`));
    await expect.poll(events(page)).toEqual([{ code: CODES.WHATSAPP, event: "qr_visit" }]);
  });

  test("a campaign for another page opens it with the code, counts the scan, and puts the code in the chat message", async ({ request, page }) => {
    const response = await request.get(`/o/${CODES.PRICING}?s=q`, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(response.headers().location).toBe(`/pricing?c=${CODES.PRICING}&s=q&utm_source=print&utm_medium=qr&utm_campaign=${CODES.PRICING}`);
    await expect.poll(events(page)).toEqual([{ code: CODES.PRICING, event: "qr_visit" }]);

    await page.goto(`/pricing?c=${CODES.PRICING}`);
    // Stop the chat from really opening: the click listener that adds the code runs first, in the capture phase.
    await page.evaluate(() => document.addEventListener("click", (event) => event.preventDefault()));
    const chat = page.locator('a[href^="https://wa.me/"]').first();
    await chat.click({ force: true });
    const text = new URL((await chat.getAttribute("href")) ?? "").searchParams.get("text") ?? "";
    expect(text.endsWith(`Ref ${CODES.PRICING}`)).toBe(true);
    await expect.poll(events(page)).toEqual([{ code: CODES.PRICING, event: "qr_visit" }, { code: CODES.PRICING, event: "whatsapp_click" }]);
  });

  test("lands on the offer page with the code in the address", async ({ page }) => {
    await page.goto(`/o/${CODES.LIVE}?s=q`);
    await expect(page).toHaveURL(new RegExp(`${OFFER}\\?c=${CODES.LIVE}&s=q&utm_source=print`));
    await expect(page.getByRole("heading", { level: 1 })).toContainText("online store");
    await expect(page.locator(".store-campaign")).toHaveAttribute("data-campaign-code", CODES.LIVE);
  });
});

test.describe("the platform stand-in", () => {
  test("answers like the platform: 401 without the token, 404 for others, 204 for an event", async ({ request }) => {
    expect((await request.get(`${PLATFORM}/api/campaigns/${CODES.LIVE}`)).status()).toBe(401);
    expect((await request.post(`${PLATFORM}/api/campaign-events`, { data: { code: CODES.LIVE, event: "visit" } })).status()).toBe(401);
    const headers = { authorization: "Bearer e2e-leads-token-e2e-leads-token-e2e-0" };
    expect((await request.get(`${PLATFORM}/api/campaigns/V9V9V9`, { headers })).status()).toBe(404);
    expect((await request.get(`${PLATFORM}/api/campaigns/${CODES.LIVE}`, { headers })).status()).toBe(200);
    expect((await request.post(`${PLATFORM}/api/campaign-events`, { headers, data: { code: CODES.LIVE, event: "nonsense" } })).status()).toBe(400);
  });
});

test.describe("the offer page for a visitor in India", () => {
  test("shows a live campaign's discount, and the testimonial discount once the box is ticked", async ({ page }) => {
    await page.goto(`${OFFER}?c=${CODES.LIVE}`);
    const { campaign, testimonial, list } = LIVE.INR;
    await expect(sheet(page).getByRole("listitem")).toHaveText([`${money(campaign, "INR")} Campaign Discount`]);
    await expect(sheet(page).locator("s")).toHaveText(new RegExp(money(list, "INR")));
    await expect(sheet(page).getByText(money(list - campaign, "INR"), { exact: true })).toBeVisible();

    await page.getByRole("checkbox", { name: /extra .* on the build/ }).check();
    await expect(sheet(page).getByRole("listitem")).toHaveText([`${money(campaign, "INR")} Campaign Discount`, `${money(testimonial, "INR")} Testimonial Discount`]);
    await expect(sheet(page).getByText(money(list - campaign - testimonial, "INR"), { exact: true })).toBeVisible();
  });

  for (const [state, code] of [["paused", CODES.PAUSED], ["ended", CODES.ENDED]] as const) {
    test(`shows the standard price for a ${state} campaign`, async ({ page }) => {
      await page.goto(`${OFFER}?c=${code}`);
      await expect(sheet(page).getByText(money(LIVE.INR.list, "INR"), { exact: true })).toBeVisible();
      await expect(sheet(page).locator("s")).toHaveCount(0);
      await expect(sheet(page).getByRole("listitem")).toHaveCount(0);
      await expect(page.getByRole("checkbox", { name: /extra .* on the build/ })).toHaveCount(0);
    });
  }

  test("shows the standard price for an unknown code", async ({ page }) => {
    await page.goto(`${OFFER}?c=V9V9V9`);
    await expect(sheet(page).getByText(money(LIVE.INR.list, "INR"), { exact: true })).toBeVisible();
    await expect(sheet(page).locator("s")).toHaveCount(0);
  });

  test("hides the testimonial box and its FAQ answer when the testimonial amount is 0", async ({ page }) => {
    const question = page.getByText("When do I record the testimonial?");
    await page.goto(`${OFFER}?c=${CODES.NO_TESTIMONIAL}`);
    await expect(sheet(page).getByRole("listitem")).toHaveText([`${money(15000, "INR")} Campaign Discount`]);
    await expect(page.getByRole("checkbox", { name: /extra .* on the build/ })).toHaveCount(0);
    await expect(question).toHaveCount(0);

    await page.goto(`${OFFER}?c=${CODES.LIVE}`);
    await expect(page.getByRole("checkbox", { name: /extra .* on the build/ })).toBeVisible();
    await expect(question.first()).toBeAttached();
  });

  test("uses the default campaign when the address has no code, or one that is not a code", async ({ page }) => {
    for (const query of ["", "?c=K7Q2M0"]) {
      await page.goto(`${OFFER}${query}`);
      await expect(page.locator(".store-campaign")).toHaveAttribute("data-campaign-code", CODES.DEFAULT);
      await expect(sheet(page).getByRole("listitem")).toHaveText([`${money(5000, "INR")} Campaign Discount`]);
      await expect(sheet(page).getByText(money(LIVE.INR.list - 5000, "INR"), { exact: true })).toBeVisible();
    }
  });

  test("shows the standard price and keeps WhatsApp working when the platform does not answer", async ({ page }) => {
    await page.goto(`${OFFER}?c=${CODES.DOWN}`);
    await expect(sheet(page).getByText(money(LIVE.INR.list, "INR"), { exact: true })).toBeVisible();
    await expect(sheet(page).getByRole("listitem")).toHaveCount(0);
    const messages = await whatsappMessages(page);
    expect(messages).toHaveLength(3);
    for (const message of messages) {
      // The site's own wording: no amount is invented, and the code still ends the message.
      expect(message).toMatch(/^Hi BrandBasket!/);
      expect(message).not.toMatch(/[₹$]/);
      expect(message.endsWith(` Ref ${CODES.DOWN}`)).toBe(true);
    }
    await keepWhatsAppLocal(page);
    const popup = page.waitForEvent("popup");
    await sheet(page).getByRole("link", { name: "Chat on WhatsApp" }).click();
    expect((await popup).url()).toContain(businessDetails.whatsappHref);
  });
});

test.describe("the offer page for a visitor outside India", () => {
  test.use({ extraHTTPHeaders: { [COUNTRY]: "US" } });

  test("shows the live campaign in dollars and never prints GST, tax, incl. or UPI", async ({ page }) => {
    await page.goto(`${OFFER}?c=${CODES.LIVE}`);
    const { campaign, testimonial, list } = LIVE.USD;
    await expect(sheet(page).getByRole("listitem")).toHaveText([`${money(campaign, "USD")} Campaign Discount`]);
    await expect(sheet(page).locator("s")).toHaveText(new RegExp(money(list, "USD").replace("$", "\\$")));
    await expect(sheet(page).getByText(money(list - campaign, "USD"), { exact: true })).toBeVisible();
    await page.getByRole("checkbox", { name: /extra .* on the build/ }).check();
    await expect(sheet(page).getByText(money(list - campaign - testimonial, "USD"), { exact: true })).toBeVisible();

    const text = await page.locator("body").innerText();
    expect(text).not.toContain("₹");
    expect(text).not.toMatch(NO_TAX_TALK);
  });

  test("shows the standard dollar price for a paused campaign, and offers the India offer", async ({ page }) => {
    await page.goto(`${OFFER}?c=${CODES.PAUSED}`);
    await expect(sheet(page).getByText(money(LIVE.USD.list, "USD"), { exact: true })).toBeVisible();
    await expect(sheet(page).getByRole("listitem")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "See the India offer in rupees" })).toHaveAttribute("href", new RegExp(`c=${CODES.PAUSED}`));
    expect(await page.locator("body").innerText()).not.toMatch(NO_TAX_TALK);
  });

  test("shows the standard dollar price when the campaign has no dollar offer", async ({ page }) => {
    await page.goto(`${OFFER}?c=${CODES.NO_TESTIMONIAL}`);
    await expect(sheet(page).getByText(money(LIVE.USD.list, "USD"), { exact: true })).toBeVisible();
    await expect(sheet(page).getByRole("listitem")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "See the India offer in rupees" })).toBeVisible();
  });
});

test.describe("the WhatsApp message", () => {
  test("ends with Ref CODE and carries the rupee discount, then the testimonial choice", async ({ page }) => {
    await page.goto(`${OFFER}?c=${CODES.LIVE}`);
    const [first, ...rest] = await whatsappMessages(page);
    expect(rest).toHaveLength(2);
    expect(first).toContain(`with the ${money(LIVE.INR.campaign, "INR")} off.`);
    expect(first?.endsWith(` Ref ${CODES.LIVE}`)).toBe(true);
    for (const message of rest) expect(message).toBe(first);

    await page.getByRole("checkbox", { name: /extra .* on the build/ }).check();
    for (const message of await whatsappMessages(page)) {
      expect(message).toContain("video testimonial");
      expect(message.endsWith(` Ref ${CODES.LIVE}`)).toBe(true);
    }
  });

  test("carries the dollar discount for a visitor outside India", async ({ browser }) => {
    const context = await browser.newContext({ extraHTTPHeaders: { [COUNTRY]: "US" }, storageState: undefined });
    try {
      const page = await context.newPage();
      await page.goto(`${OFFER}?c=${CODES.LIVE}`);
      for (const message of await whatsappMessages(page)) {
        expect(message).toContain(`with the ${money(LIVE.USD.campaign, "USD")} off.`);
        expect(message).not.toContain("₹");
        expect(message.endsWith(` Ref ${CODES.LIVE}`)).toBe(true);
      }
    } finally {
      await context.close();
    }
  });

  test("names no amount for a paused campaign, and still ends with its code", async ({ page }) => {
    await page.goto(`${OFFER}?c=${CODES.PAUSED}`);
    for (const message of await whatsappMessages(page)) {
      expect(message).not.toMatch(/[₹$]/);
      expect(message.endsWith(` Ref ${CODES.PAUSED}`)).toBe(true);
    }
  });
});

test.describe("counting", () => {
  test("records one visit for a normal browser, and a qr_visit for the QR link", async ({ page }) => {
    await page.goto(`${OFFER}?c=${CODES.LIVE}`);
    await expect.poll(events(page)).toEqual([{ code: CODES.LIVE, event: "visit" }]);
    // A later click is the barrier: when it is counted, any second visit would be counted too.
    await page.getByRole("link", { name: "See full price breakdown" }).click();
    await expect.poll(events(page)).toEqual([{ code: CODES.LIVE, event: "visit" }, { code: CODES.LIVE, event: "price_click" }]);

    await page.request.delete(`${PLATFORM}/__test/records`);
    await page.goto(`${OFFER}?c=${CODES.LIVE}&s=q`);
    await expect.poll(events(page)).toEqual([{ code: CODES.LIVE, event: "qr_visit" }]);
  });

  test("counts a visit with no code against the default campaign", async ({ page }) => {
    await page.goto(OFFER);
    await expect.poll(events(page)).toEqual([{ code: CODES.DEFAULT, event: "visit" }]);
  });

  test("counts nothing when the campaign cannot be read", async ({ page }) => {
    await page.goto(`${OFFER}?c=${CODES.DOWN}`);
    // The click on a page with a code is the barrier: it is counted, and no visit came before it.
    await page.getByRole("link", { name: "See full price breakdown" }).click();
    await expect.poll(events(page)).toEqual([{ code: CODES.DOWN, event: "price_click" }]);
  });

  test.describe("a search engine's crawler", () => {
    test.use({ userAgent: BOT });

    test("is not counted as a visit", async ({ page }) => {
      await page.goto(`${OFFER}?c=${CODES.LIVE}`);
      await expect(page.locator(".store-campaign")).toHaveAttribute("data-campaign-code", CODES.LIVE);
      // The click is the barrier: it comes after the page was served, so a visit would be counted before it.
      await page.getByRole("link", { name: "See full price breakdown" }).click();
      await expect.poll(events(page)).toEqual([{ code: CODES.LIVE, event: "price_click" }]);
    });
  });

  test("counts price_click and whatsapp_click, each against the page's code", async ({ page }) => {
    await keepWhatsAppLocal(page);
    await page.goto(`${OFFER}?c=${CODES.PAUSED}`);
    await expect.poll(events(page)).toEqual([{ code: CODES.PAUSED, event: "visit" }]);
    await page.getByRole("link", { name: "See full price breakdown" }).click();
    await sheet(page).getByRole("link", { name: "Chat on WhatsApp" }).click();
    await expect.poll(events(page)).toEqual([
      { code: CODES.PAUSED, event: "visit" },
      { code: CODES.PAUSED, event: "price_click" },
      { code: CODES.PAUSED, event: "whatsapp_click" },
    ]);
  });

  test("counts no click on a page that carries no campaign code", async ({ page }) => {
    await keepWhatsAppLocal(page);
    await page.goto("/");
    await page.getByRole("link", { name: "Chat on WhatsApp" }).first().click();
    // Then one counted click on a campaign page: it is the barrier, and the click before it left no event.
    await page.goto(`${OFFER}?c=${CODES.LIVE}`);
    await page.getByRole("link", { name: "See full price breakdown" }).click();
    await expect.poll(events(page)).toEqual([{ code: CODES.LIVE, event: "visit" }, { code: CODES.LIVE, event: "price_click" }]);
  });

  test("the click route refuses a bad code or event and never reaches the platform with them", async ({ page }) => {
    for (const data of [{ code: "K7Q2M0", event: "price_click" }, { code: CODES.LIVE, event: "visit" }, { code: CODES.LIVE }]) {
      expect((await page.request.post("/api/campaign-event", { data })).status()).toBe(400);
    }
    expect((await page.request.post("/api/campaign-event", { data: { code: "k7q-2mx", event: "booking_start" } })).status()).toBe(204);
    await expect.poll(events(page)).toEqual([{ code: CODES.LIVE, event: "booking_start" }]);
  });
});

test.describe("the code on forms", () => {
  async function submitContact(page: Page, path: string): Promise<Record<string, unknown>> {
    let posted: Record<string, unknown> = {};
    await page.route("**/api/form-token", (route) => route.fulfill({ json: { token: "e2e-token" } }));
    await page.route("**/api/contact", (route) => {
      posted = route.request().postDataJSON() as Record<string, unknown>;
      return route.fulfill({ json: { ok: true } });
    });
    await page.goto(path);
    await page.getByLabel(CONTACT_LABELS.name).fill("Asha Rao");
    await page.getByLabel(CONTACT_LABELS.phone).fill("98765 43210");
    await page.getByLabel(CONTACT_LABELS.email).fill("asha@example.com");
    await page.getByLabel(CONTACT_LABELS.business).fill("Asha Stores");
    await page.getByRole("textbox", { name: CONTACT_LABELS.message }).fill("Please call me this week");
    await page.getByRole("checkbox", { name: /privacy policy/ }).check();
    await page.getByRole("button", { name: CONTACT_FORM_COPY.submit }).click();
    await expect.poll(() => Object.keys(posted).length).toBeGreaterThan(0);
    return posted;
  }

  test("the contact form sends the normalised code from the address", async ({ page }) => {
    expect((await submitContact(page, "/contact?c=k7q-2mx")).campaign).toBe(CODES.LIVE);
  });

  test("the contact form sends no campaign without a code or with one that is not a code", async ({ page }) => {
    expect(await submitContact(page, "/contact")).not.toHaveProperty("campaign");
    expect(await submitContact(page, "/contact?c=K7Q2M0")).not.toHaveProperty("campaign");
  });
});
