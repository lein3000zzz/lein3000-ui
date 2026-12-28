# lein3000-ui

The look my projects share: colours, the box that closes into a frame on hover, dots under the pointer, soft fades.

Plain CSS and a little plain JS, so it works in a React app and in a page with no build step.

## Pieces

`src/all.css` is everything below. Each is also a file of its own.

| Category | File | Classes | What it is |
| --- | --- | --- | --- |
| Basics | `tokens.css` | | The colours, for light and dark |
| | `soft.css` | `data-palette="soft"` | A second palette. See below |
| | `fade.css` | `.lein-fade` | Settles in on scroll, both ways. Needs `motion.js` |
| Buttons | `button.css` | `.lein-button`, `-primary`, `-quiet`, `-danger`, `-small`, `-icon` | Buttons, and links that look like them |
| Containers | `box.css` | `.lein-box` | Corners that close into a frame on hover or keyboard focus |
| | `dialog.css` | `.lein-dialog` | A `<dialog>` |
| | `fold.css` | `.lein-fold` | A collapsible `<details>` |
| | `menu.css` | `.lein-menu`, `-danger` | A list of things to do. Opens on its own with `popover` |
| | `tabs.css` | `.lein-tabs` | The look of a tab list, without the switching |
| Data | `bar.css` | `.lein-bar`, `-accent` | A `<progress>` as a row of cells |
| | `chip.css` | `.lein-chip`, `-strong`, `-live` | Small labels |
| | `code.css` | `.lein-code` | Code in a line, or in a box on a `<pre>` |
| | `facts.css` | `.lein-facts` | Names and values, on a `<dl>` |
| | `table.css` | `.lein-table`, `-number` | A table |
| Feedback | `loading.css` | `.lein-loading`, `.lein-placeholder`, `aria-busy` on a button | Waiting |
| | `notice.css` | `.lein-notice`, `-danger` | A message |
| | `tooltip.css` | `.lein-tip`, `.lein-tooltip` | A few words about a control |
| Forms | `check.css` | `.lein-check`, `.lein-switch` | Checkbox, radio and switch |
| | `choice.css` | `.lein-choice` | One of a few, side by side |
| | `field.css` | `.lein-field` | Input, textarea and select |

A variant goes next to its base class: `class="lein-button lein-button-primary"`.

The rest: `system.css` optionally follows the system theme, `motion.js` runs the dots and the fades, and `auto.js` starts it on a page with no script of its own.

## Use

In a plain page:

```html
<link rel="stylesheet" href="all.css">
<script type="module" src="auto.js"></script>
```

With Tailwind 4, in the app's stylesheet, so its utilities can still change a piece:

```css
@import 'tailwindcss';
@import 'lein3000-ui/tailwind.css';
```

In React, once, at the top of the app:

```tsx
import { start } from 'lein3000-ui'

useEffect(() => start(), [])
```

Elements added later are picked up on their own.

## Dark mode

Any of `class="dark"`, `data-theme="dark"` or `data-mode="dark"` on `<html>`. With none of them the page is light, or follows the system if `system.css` is loaded.

## Palettes

Both come in light and dark.

- **Stark**, the default: pure black and white, square boxes, pill buttons.
- **Soft**: near-black and off-white, quieter outlines and accent, round corners. Set `data-palette="soft"` on `<html>`, or on a part of the page along with a background and text colour of its own.

## Accent

Set `--accent-h` on `:root` for another hue, or `--neon: var(--foreground)` for none.

## Glow

`--lein-glow` sizes the glow of a box and the dots in it: `0.5` is half, `2` is double, `0` is none. Set it on `:root`, or on a single box:

```css
:root { --lein-glow: 0.6; }
```

## Demo

`npm run demo` writes `dist/demo.html`. Open it in a browser.

## Tests

`npm test` checks every piece in Chromium, Firefox and WebKit. The first time, run `npm install` and `npx playwright install` to get them.
