import { expect, style, test } from "./site.js";

for (const palette of ["stark", "soft"]) {
  for (const mode of ["light", "dark"]) {
    test(`${palette} ${mode}: text can be read in every hue`, async ({ page, show }) => {
      await show("", { attributes: `data-palette="${palette}" class="${mode}"` });
      const low = await page.evaluate(() => {
        const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        const probe = document.body.appendChild(document.createElement("i"));
        const light = (name) => {
          probe.style.color = `var(--${name})`;
          pen.fillStyle = getComputedStyle(probe).color;
          pen.fillRect(0, 0, 1, 1);
          const [r, g, b] = [...pen.getImageData(0, 0, 1, 1).data].map((value) => {
            const part = value / 255;
            return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const found = [];
        for (let hue = 0; hue < 360; hue += 10) {
          document.documentElement.style.setProperty("--accent-h", hue);
          for (const under of ["background", "card"]) {
            for (const over of ["foreground", "muted-foreground", "destructive", "neon"]) {
              const [dark, bright] = [light(under), light(over)].sort((a, b) => a - b);
              const contrast = (bright + 0.05) / (dark + 0.05);
              if (contrast < 4.5) {
                found.push(`${over} on ${under}, hue ${hue}: ${contrast.toFixed(2)}`);
              }
            }
          }
        }
        return found;
      });
      expect(low).toEqual([]);
    });
  }
}

test("a part of the page can have its own palette", async ({ page, show }) => {
  const box = '<div class="lein-box"><button class="lein-button">Go</button></div>';
  await show(`<div data-palette="soft">${box}<div data-palette="stark">${box}</div></div>`);
  const [soft, stark] = await page.locator(".lein-box").all();
  expect(await style(soft, "borderTopLeftRadius")).toBe("10px");
  expect(await style(stark, "borderTopLeftRadius")).toBe("0px");
  expect(await style(stark, "color")).toBe("rgb(0, 0, 0)");
  expect(await style(soft, "color")).not.toBe("rgb(0, 0, 0)");
});
