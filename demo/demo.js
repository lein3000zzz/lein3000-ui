import { start } from "../src/motion.js";

const page = document.documentElement;
const main = document.getElementById("parts");

const byName = (a, b) => a.localeCompare(b);

function fold(className, heading, name) {
  const item = document.createElement("details");
  item.className = `${className} lein-fold`;
  item.open = true;
  const title = document.createElement(heading);
  title.textContent = name;
  item.append(document.createElement("summary"));
  item.firstChild.append(title);
  return item;
}

const templates = [...document.querySelectorAll("template[data-category]")];
const names = [...new Set(templates.map((template) => template.dataset.category))].sort(byName);
for (const name of names) {
  const category = fold("category", "h2", name);
  const parts = document.createElement("div");
  parts.className = "parts";
  const own = templates.filter((template) => template.dataset.category === name).sort((a, b) => byName(a.title, b.title));
  for (const template of own) {
    const part = fold("part", "h3", template.title);
    const sides = document.createElement("div");
    sides.className = "sides";
    for (const mode of ["light", "dark"]) {
      const side = document.createElement("div");
      side.className = `side ${mode}`;
      side.append(template.content.cloneNode(true));
      // Each side keeps its own names, or one would switch the other.
      for (const name of ["id", "name", "popovertarget", "aria-describedby"]) {
        side.querySelectorAll(`[${name}]`).forEach((item) => item.setAttribute(name, `${item.getAttribute(name)}-${mode}`));
      }
      sides.append(side);
    }
    part.append(sides);
    parts.append(part);
  }
  category.append(parts);
  main.append(category);
}

// Closing leaves the parts inside open, so a category opens to something.
document.getElementById("open").addEventListener("click", () => main.querySelectorAll(".category, .part").forEach((item) => (item.open = true)));
document.getElementById("close").addEventListener("click", () => main.querySelectorAll(".category").forEach((item) => (item.open = false)));

main.addEventListener("click", (event) => {
  // The placeholder links go nowhere.
  if (event.target.closest('a[href="#"]')) {
    event.preventDefault();
  }
  event.target.closest("[data-dialog]")?.nextElementSibling.showModal();
  const tab = event.target.closest('[role="tab"]');
  if (tab) {
    choose(tab);
  }
});
main.addEventListener("keydown", (event) => {
  const tab = event.target.closest('[role="tab"]');
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (tab && step) {
    const tabs = [...tab.parentNode.children];
    choose(tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length]);
  }
});
function choose(tab) {
  for (const one of tab.parentNode.children) {
    one.setAttribute("aria-selected", one === tab);
    one.tabIndex = one === tab ? 0 : -1;
  }
  tab.focus();
}

const palette = document.getElementById("palette");
const pick = () => (page.dataset.palette = palette.querySelector(":checked").value);
palette.addEventListener("change", pick);
// A reload can bring back the last choice.
pick();

const hue = document.getElementById("hue");
hue.addEventListener("input", () => {
  page.style.setProperty("--accent-h", hue.value);
  document.getElementById("hue-value").value = hue.value;
});
const glow = document.getElementById("glow");
glow.addEventListener("input", () => {
  page.style.setProperty("--lein-glow", glow.value);
  document.getElementById("glow-value").value = glow.value;
});
document.getElementById("mono").addEventListener("change", (event) => {
  if (event.target.checked) {
    page.style.setProperty("--neon", "var(--foreground)");
  } else {
    page.style.removeProperty("--neon");
  }
});

start();
