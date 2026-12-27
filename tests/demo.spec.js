import { fileURLToPath } from "node:url";
import { expect, test } from "./site.js";

const root = fileURLToPath(new URL("..", import.meta.url));

// npm test builds it first.
test.beforeEach(({ page }) => page.goto(`file://${root}dist/demo.html`));

test("categories and their parts are sorted and fold", async ({ page }) => {
  const sorted = (names) => expect(names).toEqual([...names].sort());
  sorted(await page.locator("h2").allTextContents());
  for (const category of await page.locator(".category").all()) {
    sorted(await category.locator("h3").allTextContents());
  }
  await page.locator("#close").click();
  await expect(page.locator(".part").first()).toBeHidden();
  await page.locator(".category > summary").nth(1).click();
  await expect(page.locator(".category").nth(1).locator(".light .lein-button-primary").first()).toBeVisible();
});

test("the palette switch changes the page", async ({ page }) => {
  const box = page.locator(".light .lein-box").first();
  await expect(box).toHaveCSS("border-top-left-radius", "0px");
  await page.locator("#palette").getByText("Soft").click();
  await expect(box).toHaveCSS("border-top-left-radius", "10px");
});

for (const [name, width] of [["desktop", 1300], ["phone", 390]]) {
  test(`fits a ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test("reduced motion: nothing moves anywhere", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const moving = await page.evaluate(() =>
    [...document.querySelectorAll("*")].flatMap((element) =>
      [null, "::before", "::after", "::details-content"]
        .filter((part) => {
          const { animationName, transitionDuration } = getComputedStyle(element, part);
          return animationName !== "none" || /[1-9]/.test(transitionDuration);
        })
        .map((part) => element.className + (part ?? "")),
    ),
  );
  expect(moving).toEqual([]);
});
