import { readdirSync, readFileSync } from "node:fs";
import { expect, style, test } from "./site.js";

const black = "rgb(0, 0, 0)";
const white = "rgb(255, 255, 255)";

test("all.css has every piece, and none uses a gradient", () => {
  const folder = new URL("../src/", import.meta.url);
  const all = readFileSync(new URL("all.css", folder), "utf8");
  for (const name of readdirSync(folder).filter((file) => file.endsWith(".css"))) {
    expect(readFileSync(new URL(name, folder), "utf8")).not.toContain("gradient(");
    if (!["all.css", "system.css", "tailwind.css"].includes(name)) {
      expect(all).toContain(`"./${name}"`);
    }
  }
});

test("a primary link keeps its colours", async ({ page, show }) => {
  await show('<a class="lein-button lein-button-primary" href="#">Go</a>', { css: "a { color: red; }" });
  expect(await style(page.locator("a"), "backgroundColor")).toBe(black);
  expect(await style(page.locator("a"), "color")).toBe(white);
});

test("tailwind.css leaves room for a utility", async ({ page, show }) => {
  await show('<button class="lein-button wide">Go</button>', {
    styles: ["src/tailwind.css"],
    css: "@layer base { button { padding: 0; border: 0; } } @layer utilities { .wide { padding-inline: 32px; } }",
  });
  const button = page.locator("button");
  expect(await style(button, "paddingLeft")).toBe("32px");
  expect(await style(button, "borderTopWidth")).toBe("1px");
});

test("checks and switches, on inputs and on buttons", async ({ page, show }) => {
  await show(
    '<input class="lein-check" type="checkbox"><input class="lein-switch" type="checkbox" role="switch">' +
      '<button class="lein-check" role="checkbox" aria-checked="true"></button><button class="lein-switch" role="switch" aria-checked="true"></button>',
  );
  for (const input of await page.locator("input").all()) {
    await input.check();
    await expect.poll(() => style(input, "backgroundColor")).toBe(black);
  }
  for (const button of await page.locator("button").all()) {
    expect(await style(button, "backgroundColor")).toBe(black);
  }
});

test("a choice moves", async ({ page, show }) => {
  await show('<fieldset class="lein-choice"><label><input type="radio" name="a" checked>One</label><label><input type="radio" name="a">Two</label></fieldset>');
  await page.getByText("Two").click();
  await expect.poll(() => style(page.getByText("Two"), "backgroundColor")).toBe(black);
  await expect.poll(() => style(page.getByText("One"), "backgroundColor")).toBe("rgba(0, 0, 0, 0)");
});

test("a select is as tall as an input", async ({ page, show }) => {
  await show('<input class="lein-field"><select class="lein-field"><option>One</option></select>');
  const [input, select] = [await page.locator("input").boundingBox(), await page.locator("select").boundingBox()];
  expect(Math.abs(input.height - select.height)).toBeLessThan(1);
});

test("an open fold does not cut what is inside", async ({ page, show }) => {
  await show('<details class="lein-fold"><summary>More</summary><p>text</p></details>');
  await page.locator("summary").click();
  await expect(page.locator("p")).toBeVisible();
  await expect.poll(() => style(page.locator("details"), "overflowY", "::details-content")).toBe("visible");
});

test("a menu opens under its button and closes", async ({ page, show }) => {
  await show('<button class="lein-button" id="open" popovertarget="menu">Open</button><div class="lein-menu" id="menu" popover><button>Rename</button></div>', {
    css: "#open { position: absolute; left: 300px; top: 200px; }",
  });
  const menu = page.locator("#menu");
  await expect(menu).toBeHidden();
  await page.locator("#open").click();
  await expect(menu).toBeVisible();
  const [button, list] = [await page.locator("#open").boundingBox(), await menu.boundingBox()];
  expect(Math.abs(list.x - button.x)).toBeLessThan(1);
  expect(list.y).toBeGreaterThanOrEqual(button.y + button.height);
  expect(list.y).toBeLessThan(button.y + button.height + 12);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
});

test("a tooltip shows on hover and on keyboard focus", async ({ page, show }) => {
  await show('<span class="lein-tip"><button>Add</button><span class="lein-tooltip" role="tooltip">Add a page</span></span>', { css: ".lein-tip { margin: 100px; }" });
  const tip = page.getByRole("tooltip", { includeHidden: true });
  await expect(tip).toBeHidden();
  await page.locator("button").hover();
  await expect(tip).toBeVisible();
  await page.mouse.move(900, 600);
  await expect(tip).toBeHidden();
  await page.keyboard.press("Shift");
  await page.locator("button").focus();
  await expect(tip).toBeVisible();
});

test("a dialog opens in the middle", async ({ page, show }) => {
  await show('<dialog class="lein-dialog">text</dialog>');
  await page.locator("dialog").evaluate((dialog) => dialog.showModal());
  await expect(page.locator("dialog")).toBeVisible();
  const { x, width } = await page.locator("dialog").boundingBox();
  expect(Math.abs(x + width / 2 - 650)).toBeLessThan(10);
});
