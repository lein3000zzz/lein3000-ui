import { expect, style, test } from "./site.js";

const white = "rgb(255, 255, 255)";
const black = "rgb(0, 0, 0)";

for (const [attributes, follows, system, colour] of [
  ["", false, "light", white],
  // polythought-go: a missing .dark is its light mode, whatever the system says.
  ["", false, "dark", white],
  ['class="dark"', false, "light", black],
  ['data-mode="dark"', false, "light", black],
  ['data-theme="dark"', false, "light", black],
  ["", true, "light", white],
  ["", true, "dark", black],
  ['data-theme="light"', true, "dark", white],
  ['data-theme="dark"', true, "light", black],
  ['class="light"', true, "dark", white],
  ['class="dark"', true, "light", black],
]) {
  test(`${attributes || "no switch"}, ${system} system${follows ? ", system.css" : ""}`, async ({ page, show }) => {
    await page.emulateMedia({ colorScheme: system });
    await show("", { attributes, styles: ["src/all.css", ...(follows ? ["src/system.css"] : [])] });
    expect(await style(page.locator("body"), "backgroundColor")).toBe(colour);
  });
}

test("a dark part in a light page", async ({ page, show }) => {
  await show('<div class="dark"><div class="lein-box">text</div></div>');
  expect(await style(page.locator("body"), "backgroundColor")).toBe(white);
  expect(await style(page.locator(".lein-box"), "backgroundColor")).toBe("rgb(10, 10, 10)");
});
