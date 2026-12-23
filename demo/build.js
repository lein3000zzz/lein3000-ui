// Puts the demo into one file, dist/demo.html, that opens with a double click:
// browsers do not load script modules from disk.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
// all.css is a list of imports, each of them next to it.
const styles = (path) => read(path).replace(/@import "\.\/(.+?)";/g, (_, name) => read("../src/" + name));
const script =
  read("../src/motion.js").replace("export function start", "function start") +
  read("demo.js").replace(/^import .*\n/, "");
const page = read("index.html")
  .replace(/<link rel="stylesheet" href="(.+?)">/g, (_, path) => `<style>\n${styles(path)}</style>`)
  .replace('<script type="module" src="demo.js"></script>', () => `<script type="module">\n${script}</script>`);

mkdirSync(new URL("../dist/", import.meta.url), { recursive: true });
writeFileSync(new URL("../dist/demo.html", import.meta.url), page);
console.log("dist/demo.html");
