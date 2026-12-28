import { expect, style, test } from "./site.js";

const box = '<div class="lein-box" id="box"><p>text</p><a href="#" id="link">link</a></div>';
const boxCss = "#box { box-sizing: border-box; width: 400px; height: 200px; margin: 40px; padding: 20px; }";
const frame = (page) => style(page.locator("#box"), "width", "::before").then(parseFloat);
const ink = (page) =>
  page.locator("#box").evaluate((element) => {
    const canvas = element.querySelector("canvas");
    const data = canvas?.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data ?? [];
    return data.filter((value, index) => index % 4 === 3 && value > 0).length;
  });

test("a box is corners until the pointer is on it", async ({ page, show }) => {
  await show(box, { css: boxCss });
  const text = await page.locator("p").boundingBox();
  expect(await frame(page)).toBe(14);
  expect(await style(page.locator("#box"), "boxShadow")).toBe("none");

  await page.mouse.move(200, 140);
  await expect.poll(() => frame(page)).toBe(400);
  await expect.poll(() => ink(page)).toBeGreaterThan(50);
  expect(await style(page.locator("#box"), "boxShadow")).not.toBe("none");
  expect(await page.locator("p").boundingBox()).toEqual(text);

  await page.mouse.move(900, 600);
  await expect.poll(() => frame(page)).toBe(14);
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("--lein-glow sizes the dots and the frame's glow", async ({ page, show }) => {
  await show(box, { css: `${boxCss} #box.half { --lein-glow: 0.5; } #box.none { --lein-glow: 0; }` });
  const glow = async (name) => {
    await page.mouse.move(900, 600);
    await expect(page.locator("canvas")).toHaveCount(0);
    await page.locator("#box").evaluate((element, value) => (element.className = `lein-box ${value}`), name);
    await page.mouse.move(240, 140);
    await expect(page.locator("canvas")).toHaveCount(1);
    // Long enough for the dots and the frame to settle.
    await page.waitForTimeout(900);
    return { dots: await ink(page), shadow: await style(page.locator("#box"), "boxShadow") };
  };
  const [full, half, none] = [await glow(""), await glow("half"), await glow("none")];
  expect(full.shadow).toContain("0px 0px 24px");
  expect(half.shadow).toContain("0px 0px 12px");
  expect(none.shadow).toContain("0px 0px 0px");
  expect(half.dots).toBeGreaterThan(0);
  expect(half.dots).toBeLessThan(full.dots * 0.6);
  expect(none.dots).toBe(0);
});

test("the dots follow a box that grows", async ({ page, show }) => {
  await show(box, { css: `${boxCss} #box.tall { height: 300px; }` });
  await page.mouse.move(200, 140);
  await expect(page.locator("canvas")).toHaveCount(1);
  await page.locator("#box").evaluate((element) => element.classList.add("tall"));
  await page.mouse.move(210, 150);
  await expect.poll(() => page.locator("canvas").evaluate((canvas) => canvas.height)).toBe(298);
});

const button = box.replace('<a href="#" id="link">link</a>', '<button id="link">link</button>');

test("a click does not leave the frame closed", async ({ page, show }) => {
  await show(button, { css: boxCss });
  await page.locator("#link").click();
  await page.mouse.move(900, 600);
  await expect.poll(() => frame(page)).toBe(14);
});

test("the keyboard closes the frame", async ({ page, show, browserName }) => {
  await show(button, { css: boxCss });
  // Safari's Tab skips buttons unless Option is held.
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(page.locator("#link")).toBeFocused();
  await expect.poll(() => frame(page)).toBe(400);
});

const rows = Array.from({ length: 40 }, (_, row) => `<div class="lein-fade" id="row${row}">${row}</div>`).join("");
const rowsCss = ".lein-fade { height: 60px; }";
const hidden = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll(".lein-fade")]
      .filter((row) => {
        const { top, bottom } = row.getBoundingClientRect();
        return bottom > 0 && top < innerHeight && getComputedStyle(row).opacity !== "1";
      })
      .map((row) => row.id),
  );

test("rows fade in from the side they left by", async ({ page, show }) => {
  await show(rows, { css: rowsCss });
  const first = page.locator("#row0");
  const last = page.locator("#row39");
  await expect(last).toHaveAttribute("data-lein-fade", "waits");
  await expect(first).not.toHaveAttribute("data-lein-fade");
  expect(await last.evaluate((row) => row.style.getPropertyValue("--lein-from"))).toBe("8px");

  // The very end too, where a row can rest just inside the edge.
  for (const to of [900, 1e6]) {
    await page.evaluate((y) => scrollTo(0, y), to);
    await expect(first).toHaveAttribute("data-lein-fade", "waits");
    await expect.poll(() => hidden(page)).toEqual([]);
  }
  await expect(last).toHaveAttribute("data-lein-fade", "arrives");
  expect(await first.evaluate((row) => row.style.getPropertyValue("--lein-from"))).toBe("-8px");
  await page.evaluate(() => scrollTo(0, 0));
  await expect(first).toHaveAttribute("data-lein-fade", "arrives");
  await expect.poll(() => hidden(page)).toEqual([]);
});

test("rows added later fade, and stopping puts everything back", async ({ page, show }) => {
  await show(`<main>${rows}</main>`, { css: rowsCss, script: false });
  await page.evaluate(async () => {
    const { start } = await import("/src/motion.js");
    window.stop = start();
    const late = document.createElement("div");
    late.className = "lein-fade";
    late.id = "late";
    document.querySelector("main").append(late);
  });
  await expect(page.locator("#late")).toHaveAttribute("data-lein-fade", "waits");
  await page.evaluate(() => window.stop());
  await expect(page.locator("[data-lein-fade]")).toHaveCount(0);
});

test("without the script nothing is hidden", async ({ page, show }) => {
  await show(rows, { css: rowsCss, script: false });
  expect(await style(page.locator("#row39"), "opacity")).toBe("1");
});

test("reduced motion keeps everything still", async ({ page, show }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await show(box + rows, { css: boxCss + rowsCss });
  await expect(page.locator("#row39")).toHaveAttribute("data-lein-fade", "waits");
  expect(await style(page.locator("#row39"), "opacity")).toBe("1");
  await page.mouse.move(200, 140);
  expect(await frame(page)).toBe(400);
  await expect(page.locator("canvas")).toHaveCount(0);
});
