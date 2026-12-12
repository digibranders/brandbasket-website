// e2e/basket.spec.ts
import { expect, type Locator, type Page, test } from "@playwright/test";
import { dockLabel } from "@/components/basket/basket-view";
import { BASKET_COPY } from "@/content/basket";
import { slotLabel } from "@/content/basket-card";
import { formatMoney } from "@/lib/currency";
import { type BasketPick, isPlanPaused, monthlyTotal, PAUSED_PLAN_IDS, PLAN_IDS, type PlanId } from "@/lib/pricing";
import { seedBasket } from "./seed-basket";

test("the basket renders cast shadows as well as its main scene", async ({ page }) => {
  await seedBasket(page, ["website"]);
  await page.addInitScript(() => {
    const state = { offscreenDraws: 0, shadowReceivers: 0, minFilter: 0, magFilter: 0 };
    (window as Window & { basketShadows?: typeof state }).basketShadows = state;
    const prototype = WebGL2RenderingContext.prototype;
    const bindFramebuffer = prototype.bindFramebuffer;
    const drawElements = prototype.drawElements;
    const getUniformLocation = prototype.getUniformLocation;
    const attachTexture = prototype.framebufferTexture2D;
    let shadowTexture: WebGLTexture | null = null;
    let offscreen = false;
    prototype.framebufferTexture2D = function (target, attachment, textureTarget, texture, level) {
      if (attachment === this.COLOR_ATTACHMENT0) shadowTexture = texture;
      attachTexture.call(this, target, attachment, textureTarget, texture, level);
    };
    prototype.bindFramebuffer = function (target, framebuffer) {
      offscreen = framebuffer !== null;
      bindFramebuffer.call(this, target, framebuffer);
    };
    prototype.drawElements = function (mode, count, type, offset) {
      if (offscreen) {
        state.offscreenDraws++;
        if (shadowTexture && !state.minFilter) {
          const previous: WebGLTexture | null = this.getParameter(this.TEXTURE_BINDING_2D);
          this.bindTexture(this.TEXTURE_2D, shadowTexture);
          state.minFilter = this.getTexParameter(this.TEXTURE_2D, this.TEXTURE_MIN_FILTER);
          state.magFilter = this.getTexParameter(this.TEXTURE_2D, this.TEXTURE_MAG_FILTER);
          this.bindTexture(this.TEXTURE_2D, previous);
        }
      }
      drawElements.call(this, mode, count, type, offset);
    };
    prototype.getUniformLocation = function (program, name) {
      const location = getUniformLocation.call(this, program, name);
      if (location && name === "tShadow") state.shadowReceivers++;
      return location;
    };
  });
  await page.goto("/services/business-website");
  const stage = page.getByRole("img", { name: /A woven.*basket/ }).first();
  await stage.scrollIntoViewIfNeeded();
  await expect(stage.locator("canvas")).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => page.evaluate(() => (window as Window & { basketShadows?: { offscreenDraws: number } }).basketShadows?.offscreenDraws ?? 0)).toBeGreaterThan(0);
  const receivers = await page.evaluate(() => (window as Window & { basketShadows?: { shadowReceivers: number } }).basketShadows?.shadowReceivers ?? 0);
  expect(receivers).toBeGreaterThan(0);
  const filtering = await page.evaluate(() => {
    const state = (window as Window & { basketShadows?: { minFilter: number; magFilter: number } }).basketShadows;
    return { min: state?.minFilter, mag: state?.magFilter, nearest: WebGL2RenderingContext.NEAREST };
  });
  expect(filtering.min).toBe(filtering.nearest);
  expect(filtering.mag).toBe(filtering.nearest);
});

const PICKS: readonly BasketPick[] = [
  { website: true, social: false, ads: false },
  { website: true, social: true, ads: false },
  { website: true, social: false, ads: true },
  { website: true, social: true, ads: true },
];

const pickTotal = (pick: BasketPick): string => formatMoney(monthlyTotal(pick, "INR", false), "INR");

/** Plans a visitor can put in the basket: a paused plan shows "Coming soon" instead (PAUSED_PLAN_IDS). */
const SOLD_PLAN_IDS = PLAN_IDS.filter((id) => !isPlanPaused(id));

/**
 * The pricing page has no total of its own: the plan columns (#compare) hold the Add to basket buttons and the basket dock carries the
 * count and the total (its label, dockLabel). The dock shows below 1000px, so these specs run at phone width.
 */
test.describe("on the pricing page", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  const planButton = (page: Page, id: PlanId, added: boolean): Locator => page.locator("#compare").getByRole("button", { name: slotLabel(id, added), exact: true });
  const dockTrigger = (page: Page): Locator => page.locator("[data-basket-dock] [data-basket-trigger][aria-label]");
  const expectDock = (page: Page, pick: BasketPick): Promise<void> =>
    expect(dockTrigger(page)).toHaveAttribute("aria-label", dockLabel(PLAN_IDS.filter((id) => pick[id]).length, pickTotal(pick), "INR"));
  const EMPTY: BasketPick = { website: false, social: false, ads: false };

  for (const pick of PICKS.filter((candidate) => PAUSED_PLAN_IDS.every((id) => !candidate[id]))) {
    const total = pickTotal(pick);
    test(`pricing total with ${PLAN_IDS.filter((id) => pick[id]).join(" + ")} is ${total}`, async ({ page }) => {
      await page.goto("/pricing");
      // The basket starts empty: add every plan in the pick from its column.
      for (const id of PLAN_IDS) if (pick[id]) await planButton(page, id, false).click();
      await expectDock(page, pick);
    });
  }

  test("a paused plan shows Coming soon in place of its Add to basket button, so it cannot be added", async ({ page }) => {
    await page.goto("/pricing");
    const plans = page.locator("#compare");
    for (const id of PAUSED_PLAN_IDS) await expect(plans.getByRole("button", { name: slotLabel(id, false), exact: true })).toHaveCount(0);
    const soon = plans.getByRole("button", { name: BASKET_COPY.comingSoon, exact: true });
    await expect(soon).toHaveCount(PAUSED_PLAN_IDS.length);
    for (const button of await soon.all()) await expect(button).toBeDisabled();
  });

  test("a new visitor's basket starts empty, and the last plan can be taken out again", async ({ page }) => {
    await page.goto("/pricing");
    for (const id of SOLD_PLAN_IDS) await expect(planButton(page, id, false)).toHaveAttribute("aria-pressed", "false");
    await expectDock(page, EMPTY);
    await planButton(page, "website", false).click();
    await expectDock(page, PICKS[0]);
    await planButton(page, "website", true).click();
    await expect(planButton(page, "website", false)).toHaveAttribute("aria-pressed", "false");
    await expectDock(page, EMPTY);
  });

  test("the basket carries from home to pricing", async ({ page }) => {
    await page.goto("/");
    await page.locator("#plans").getByRole("button", { name: slotLabel("social", false), exact: true }).click();
    // Scrolling down to #plans hides the fixed nav; scroll back up so Open menu returns to the viewport.
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator("html")).toHaveAttribute("data-nav", "shown");
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.locator("header nav").getByRole("link", { name: "Pricing", exact: true }).click();
    await expect(page).toHaveURL(/\/pricing/);
    await expect(planButton(page, "social", true)).toHaveAttribute("aria-pressed", "true");
  });
});

test("the expected totals match the owner's figures", () => {
  // Guards the formula itself: if these move, prices changed and the owner signs off on the new figures.
  expect(PICKS.map(pickTotal)).toEqual(["₹4,999", "₹9,998", "₹9,998", "₹14,997"]);
});

test("the live basket renders and rotates without WebGL errors", async ({ page }) => {
  // Headless Chromium renders WebGL on the CPU, so drag-driven specs share their time budget with every other spec.
  test.slow();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (/WebGL.*(?:INVALID|error)|GLSL|shader error|basket stage stayed on its poster/i.test(message.text())) {
      errors.push(message.text());
    }
  });
  await page.goto("/services/business-website");
  const stage = page.getByRole("img", { name: /A woven.*basket/ }).first();
  await stage.scrollIntoViewIfNeeded();
  await expect(stage.locator("canvas")).toBeVisible({ timeout: 20_000 });
  const bounds = await stage.boundingBox();
  if (!bounds) throw new Error("The basket stage has no visible bounds");
  await page.mouse.move(bounds.x + bounds.width * 0.25, bounds.y + bounds.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width * 0.9, bounds.y + bounds.height * 0.5, { steps: 30 });
  await page.mouse.up();
  await expect(stage.locator("canvas")).toBeVisible();
  expect(errors).toEqual([]);
});

test("reduced motion keeps the basket poster visible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/services/business-website");
  const stage = page.getByRole("img", { name: /A woven.*basket/ }).first();
  await stage.scrollIntoViewIfNeeded();
  const poster = stage.locator("img");
  await expect(poster).toBeVisible();
  await expect.poll(() => poster.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await expect(stage.locator("canvas")).toHaveCount(0);
});

test("the website preview loads the original studio photograph", async ({ page }) => {
  const photograph = page.waitForResponse((response) => response.url().endsWith("/basket/studio-house.avif"), { timeout: 10_000 });
  await page.goto("/services/business-website");
  await page.getByRole("img", { name: /A woven.*basket/ }).first().scrollIntoViewIfNeeded();
  const response = await photograph;
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("image/avif");
});

test("the studio preview still renders when its photograph is unavailable", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/basket/studio-house.avif", (route) => route.abort());
  await page.goto("/services/business-website");
  const stage = page.getByRole("img", { name: /A woven.*basket/ }).first();
  await stage.scrollIntoViewIfNeeded();
  await expect(stage.locator("canvas")).toBeVisible({ timeout: 20_000 });
  await expect(stage.locator("img")).toHaveCSS("opacity", "0");
  expect(errors).toEqual([]);
});

test("basket dragging releases after focus loss, cancellation, and a missed mouseup", async ({ page }) => {
  // Headless Chromium renders WebGL on the CPU. On a two-core CI runner each frame of this spec takes seconds and the spec drives dozens of them, so it gets a budget of its own.
  test.setTimeout(300_000);
  await page.goto("/services/business-website");
  const stage = page.getByRole("img", { name: /A woven.*basket/ }).first();
  await stage.scrollIntoViewIfNeeded();
  await expect(stage.locator("canvas")).toBeVisible({ timeout: 20_000 });
  await stage.evaluate((el) => {
    el.addEventListener("pointerdown", (event) => {
      if (event instanceof PointerEvent) el.dataset.testPointer = String(event.pointerId);
    });
  });
  const bounds = await stage.boundingBox();
  if (!bounds) throw new Error("The basket stage has no visible bounds");

  for (const reason of ["blur", "cancel", "capture", "buttons", "mouseup"] as const) {
    await page.mouse.move(bounds.x + bounds.width * 0.4, bounds.y + bounds.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(bounds.x + bounds.width * 0.6, bounds.y + bounds.height * 0.5, { steps: 5 });
    await expect.poll(() => stage.evaluate((el) => el.hasPointerCapture(Number(el.dataset.testPointer)))).toBe(true);

    if (reason === "mouseup") await page.mouse.up();
    else await stage.evaluate((el, reason) => {
      const pointerId = Number(el.dataset.testPointer);
      if (reason === "blur") window.dispatchEvent(new Event("blur"));
      if (reason === "cancel") el.dispatchEvent(new PointerEvent("pointercancel", { pointerId, bubbles: true }));
      if (reason === "capture") el.releasePointerCapture(pointerId);
      if (reason === "buttons") el.dispatchEvent(new PointerEvent("pointermove", { pointerId, pointerType: "mouse", buttons: 0, bubbles: true }));
    }, reason);

    // Flush pending lostpointercapture while the physical mouse is still down.
    if (reason === "capture") await page.mouse.move(bounds.x + bounds.width * 0.65, bounds.y + bounds.height * 0.5);
    await expect.poll(() => stage.evaluate((el) => el.hasPointerCapture(Number(el.dataset.testPointer)))).toBe(false);
    await expect(stage).toHaveCSS("cursor", "grab");
    if (reason !== "mouseup") await page.mouse.up();
  }
});

test("a released basket keeps its momentum without keeping pointer capture", async ({ page }) => {
  // Headless Chromium renders WebGL on the CPU. On a two-core CI runner each frame of this spec takes seconds and the spec drives dozens of them, so it gets a budget of its own.
  test.setTimeout(300_000);
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  // Observe the basket body's real render matrix, excluding translated tiles and the shadow.
  await page.addInitScript(() => {
    const matrices = new WeakSet<WebGLUniformLocation>();
    const prototype = WebGL2RenderingContext.prototype;
    const getLocation = prototype.getUniformLocation;
    const setMatrix = prototype.uniformMatrix4fv;
    prototype.getUniformLocation = function (program, name) {
      const location = getLocation.call(this, program, name);
      if (location && name === "modelMatrix") matrices.add(location);
      return location;
    };
    prototype.uniformMatrix4fv = function (location, transpose, data) {
      if (location && matrices.has(location)) {
        const matrix = Array.from(data);
        if (Math.abs(matrix[12]) + Math.abs(matrix[13]) + Math.abs(matrix[14]) < 0.00001) {
          (window as Window & { basketAngle?: number }).basketAngle = Math.atan2(matrix[8], matrix[0]);
        }
      }
      setMatrix.call(this, location, transpose, data);
    };
  });
  await page.goto("/services/business-website");
  const stage = page.getByRole("img", { name: /A woven.*basket/ }).first();
  await stage.scrollIntoViewIfNeeded();
  await page.clock.runFor(1000);
  await expect(stage.locator("canvas")).toBeVisible({ timeout: 20_000 });
  await stage.evaluate((el) => {
    el.addEventListener("pointerdown", (event) => {
      if (event instanceof PointerEvent) el.dataset.testPointer = String(event.pointerId);
    });
  });
  const bounds = await stage.boundingBox();
  if (!bounds) throw new Error("The basket stage has no visible bounds");
  await page.mouse.move(bounds.x + bounds.width * 0.15, bounds.y + bounds.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width * 0.5, bounds.y + bounds.height * 0.5, { steps: 8 });
  await page.clock.runFor(32);
  await page.mouse.up();
  await expect.poll(() => stage.evaluate((el) => el.hasPointerCapture(Number(el.dataset.testPointer)))).toBe(false);
  const releasedAngle = await page.evaluate(() => (window as Window & { basketAngle?: number }).basketAngle);
  if (releasedAngle === undefined) throw new Error("The rendered basket angle was not observed");
  await page.clock.runFor(250);
  const angle = await page.evaluate(() => (window as Window & { basketAngle?: number }).basketAngle ?? releasedAngle);
  expect(Math.abs(Math.atan2(Math.sin(angle - releasedAngle), Math.cos(angle - releasedAngle)))).toBeGreaterThan(0.1);

  // After the coast settles, an unpressed cursor must not resume turning the basket.
  await page.clock.runFor(2500);
  await page.mouse.move(bounds.x + bounds.width * 0.1, bounds.y + bounds.height * 0.5);
  await page.clock.runFor(500);
  const leftAngle = await page.evaluate(() => (window as Window & { basketAngle?: number }).basketAngle ?? releasedAngle);
  await page.mouse.move(bounds.x + bounds.width * 0.9, bounds.y + bounds.height * 0.5);
  await page.clock.runFor(500);
  const rightAngle = await page.evaluate(() => (window as Window & { basketAngle?: number }).basketAngle ?? releasedAngle);
  const hoverTurn = Math.abs(Math.atan2(Math.sin(rightAngle - leftAngle), Math.cos(rightAngle - leftAngle)));
  expect(hoverTurn).toBeLessThan(0.025); // Allows only the existing gentle idle animation.
});

test("Dedicated Expert Monitoring is added from its card, priced in the basket and sent to checkout", async ({ page }) => {
  await page.goto("/pricing");
  await page.locator("#compare").getByRole("button", { name: slotLabel("website", false), exact: true }).click();
  await page.locator("main").getByRole("button", { name: "Add Dedicated Expert Monitoring" }).first().click();
  await expect(page.locator("main").getByRole("button", { name: "Remove Dedicated Expert Monitoring" }).first()).toHaveAttribute("aria-pressed", "true");
  await page.locator("main").getByRole("button", { name: "Start my plan" }).first().click();
  const basket = page.getByRole("dialog", { name: BASKET_COPY.dockLabel });
  await expect(basket).toBeVisible();
  await expect(basket.getByText(formatMoney(monthlyTotal({ website: true, social: false, ads: false }, "INR", true), "INR"))).toBeVisible();
  await expect(basket.getByRole("link", { name: BASKET_COPY.proceed })).toHaveAttribute("href", /\/login\?plan=website%2Cmonitoring$/);
});

test("checkout waits for a plan: with an empty basket the button is switched off", async ({ page }) => {
  await page.goto("/pricing");
  await page.locator("main").getByRole("button", { name: "Start my plan" }).first().click();
  const basket = page.getByRole("dialog", { name: BASKET_COPY.dockLabel });
  await expect(basket.getByRole("button", { name: BASKET_COPY.proceed })).toBeDisabled();
  await expect(basket.getByRole("link", { name: BASKET_COPY.proceed })).toHaveCount(0);
  await basket.getByRole("button", { name: "Add Website Management", exact: true }).click();
  await expect(basket.getByRole("button", { name: "Remove Website Management", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(basket.getByRole("link", { name: BASKET_COPY.proceed })).toHaveAttribute("href", /\/login\?plan=website$/);
});
