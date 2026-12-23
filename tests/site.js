// Serves the repository to a test page under the strictest policy a project here
// has: no inline script or style, nothing from elsewhere.
import { test as base, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const site = "http://lein.test";
const policy = "default-src 'self'; img-src 'self' data:";
const types = { css: "text/css", html: "text/html", js: "text/javascript" };

export { expect };
export const test = base.extend({
  // Fails any test whose page logs an error, a policy violation included.
  errors: [
    async ({ page }, use) => {
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
      await use(errors);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],

  // Opens a page made of body, with the given attributes on <html>.
  show: async ({ page }, use) => {
    await use(async (body, { attributes = "", styles = ["src/all.css"], script = true, css = "" } = {}) => {
      const links = [...styles, "test.css"].map((path) => `<link rel="stylesheet" href="/${path}">`).join("");
      const auto = script ? '<script type="module" src="/src/auto.js"></script>' : "";
      const html = `<!doctype html><html lang="en" ${attributes}><head><title>test</title><link rel="icon" href="data:,">${links}${auto}</head><body>${body}</body></html>`;
      await page.route(`${site}/**`, (route) => {
        const path = new URL(route.request().url()).pathname.slice(1);
        const headers = { "Content-Security-Policy": policy };
        if (path === "") {
          return route.fulfill({ body: html, contentType: types.html, headers });
        }
        if (path === "test.css") {
          return route.fulfill({ body: `body { margin: 0; background: var(--background); } ${css}`, contentType: types.css });
        }
        return existsSync(root + path)
          ? route.fulfill({ path: root + path, contentType: types[path.split(".").pop()] })
          : route.fulfill({ status: 404 });
      });
      await page.goto(`${site}/`);
    });
  },
});

export const style = (locator, property, pseudo) =>
  locator.evaluate((element, [name, part]) => getComputedStyle(element, part)[name], [property, pseudo]);
