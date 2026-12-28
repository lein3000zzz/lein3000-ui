// The motion CSS cannot do alone: dots under the pointer in a .lein-box, and
// .lein-fade elements settling in as they scroll into view, either way. Nothing
// runs while nobody is doing anything.

const GRID = 16;
// How far the light reaches where --lein-glow is 1.
const REACH = 125;

/**
 * Starts both for everything in root, including what is added later.
 * Returns a function that stops them and puts everything back.
 */
export function start(root = document) {
  const stops = [dots(root), fades(root)];
  return () => stops.forEach((stop) => stop());
}

function dots(root) {
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  // Only the boxes with dots showing: the one under the pointer and any still
  // fading out.
  const lit = new Map();
  let current = null;

  function light(box) {
    const canvas = document.createElement("canvas");
    canvas.className = "lein-dots";
    canvas.setAttribute("aria-hidden", "true");
    const pen = canvas.getContext("2d");
    if (!pen) {
      return null;
    }

    const at = { x: 0, y: 0 };
    const to = { x: 0, y: 0 };
    let width = 0;
    let height = 0;
    let left = 0;
    let top = 0;
    let level = 0;
    let want = 0;
    let last = 0;
    let frame = 0;

    // First, not last: spacing between children often skips the last one, and
    // would move when the canvas took its place.
    function measure() {
      if (canvas.parentNode !== box) {
        box.prepend(canvas);
      }
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = box.clientWidth;
      height = box.clientHeight;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      // One grid for the whole page, so neighbouring boxes line up.
      left = GRID / 2 - ((rect.left + window.scrollX) % GRID);
      top = GRID / 2 - ((rect.top + window.scrollY) % GRID);
    }

    function draw(time) {
      const past = Math.min(50, Math.max(1, time - last));
      const follow = 1 - Math.exp(-past / 55);
      last = time;
      at.x += (to.x - at.x) * follow;
      at.y += (to.y - at.y) * follow;
      level += (want - level) * (1 - Math.exp(-past / 130));

      // The box can change size, or lose the canvas to a rerender, while lit.
      if (canvas.parentNode !== box || box.clientWidth !== width || box.clientHeight !== height) {
        measure();
      }
      pen.clearRect(0, 0, width, height);
      const style = getComputedStyle(canvas);
      const glow = parseFloat(style.getPropertyValue("--lein-glow"));
      const reach = REACH * (Number.isNaN(glow) ? 1 : glow);
      pen.fillStyle = style.color;
      for (let y = top; y < height; y += GRID) {
        for (let x = left; x < width; x += GRID) {
          const far = Math.hypot(x - at.x, y - at.y);
          if (far < reach) {
            const near = 1 - far / reach;
            // Behind the text, so never bright enough to fight it.
            pen.globalAlpha = Math.min(1, near * 1.4) * 0.6 * level;
            pen.beginPath();
            pen.arc(x, y, 0.8 + 2 * near * near, 0, Math.PI * 2);
            pen.fill();
          }
        }
      }

      const moving = Math.abs(want - level) > 0.01 || Math.hypot(to.x - at.x, to.y - at.y) > 0.3;
      frame = moving ? requestAnimationFrame(draw) : 0;
      if (!moving && !want) {
        remove();
      }
    }

    function wake() {
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(draw);
      }
    }

    function remove() {
      cancelAnimationFrame(frame);
      canvas.remove();
      lit.delete(box);
    }

    measure();
    return {
      remove,
      move(event) {
        const rect = canvas.getBoundingClientRect();
        to.x = event.clientX - rect.left;
        to.y = event.clientY - rect.top;
        if (level < 0.05) {
          at.x = to.x;
          at.y = to.y;
        }
        want = 1;
        wake();
      },
      leave() {
        want = 0;
        wake();
      },
    };
  }

  function over(event) {
    const box =
      event.pointerType === "mouse" && !still?.matches ? event.target.closest?.(".lein-box") : null;
    if (box !== current) {
      lit.get(current)?.leave();
      current = box;
    }
    if (box) {
      if (!lit.has(box)) {
        const dot = light(box);
        if (!dot) {
          return;
        }
        lit.set(box, dot);
      }
      lit.get(box).move(event);
    }
  }

  function out(event) {
    // Off the page altogether. Anything else is followed by an over.
    if (!event.relatedTarget) {
      lit.get(current)?.leave();
      current = null;
    }
  }

  const passive = { passive: true };
  root.addEventListener("pointerover", over, passive);
  root.addEventListener("pointermove", over, passive);
  root.addEventListener("pointerout", out, passive);

  return () => {
    root.removeEventListener("pointerover", over, passive);
    root.removeEventListener("pointermove", over, passive);
    root.removeEventListener("pointerout", out, passive);
    [...lit.values()].forEach((dot) => dot.remove());
    current = null;
  };
}

function fades(root) {
  if (!("IntersectionObserver" in window)) {
    return () => {};
  }

  const items = new Set();
  const late = new Map();
  const waits = (item) => item.dataset.leinFade === "waits";

  function forget(item) {
    clearTimeout(late.get(item));
    late.delete(item);
  }

  function arrive(coming) {
    coming.forEach((item, order) => {
      forget(item);
      item.style.setProperty("--lein-after", Math.min(order, 5) * 60 + "ms");
      item.dataset.leinFade = "arrives";
    });
  }

  // Two lines, a little apart: reset once fully out, play once properly in.
  const edge = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting, boundingClientRect: rect } of entries) {
      forget(target);
      if (!isIntersecting) {
        // It waits on the side it left by, and comes back from there.
        const above = rect.height > 0 && rect.top + rect.height / 2 < window.innerHeight / 2;
        target.style.setProperty("--lein-from", above ? "-8px" : "8px");
        target.dataset.leinFade = "waits";
      } else if (waits(target)) {
        // At the end of a page something can rest between the lines for good.
        late.set(target, setTimeout(() => arrive([target]), 300));
      }
    }
  });
  const inside = new IntersectionObserver(
    (entries) => {
      const coming = entries
        .filter((entry) => entry.isIntersecting && waits(entry.target))
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        .map((entry) => entry.target);
      const above = (item) => item.style.getPropertyValue("--lein-from") === "-8px";
      // Going up, the lowest one comes into view first.
      arrive(coming.filter((item) => !above(item)));
      arrive(coming.filter(above).reverse());
    },
    { rootMargin: "-3% 0px -5% 0px" },
  );

  function add(item) {
    if (!items.has(item)) {
      items.add(item);
      edge.observe(item);
      inside.observe(item);
    }
  }

  function drop(item) {
    forget(item);
    items.delete(item);
    edge.unobserve(item);
    inside.unobserve(item);
    delete item.dataset.leinFade;
    item.style.removeProperty("--lein-from");
    item.style.removeProperty("--lein-after");
  }

  function each(node, visit) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      if (node.matches(".lein-fade")) {
        visit(node);
      }
      node.querySelectorAll(".lein-fade").forEach(visit);
    }
  }

  const changes = new MutationObserver((records) => {
    for (const record of records) {
      record.removedNodes.forEach((node) => {
        // Moved, not removed, if it is back on the page by now.
        if (!node.isConnected) {
          each(node, drop);
        }
      });
      record.addedNodes.forEach((node) => {
        if (node.isConnected) {
          each(node, add);
        }
      });
    }
  });

  root.querySelectorAll(".lein-fade").forEach(add);
  changes.observe(root, { childList: true, subtree: true });

  return () => {
    changes.disconnect();
    [...items].forEach(drop);
    edge.disconnect();
    inside.disconnect();
  };
}
