// src/waterfall.ts
import { partState } from "@ui-sdk/core/renderer";
import {
  waterfall
} from "@ui-sdk/core/waterfall";
import { createParts } from "./define-element.js";
import { copy, templateOf } from "./list.js";
var owner = "ui-waterfall";
var generated = /* @__PURE__ */ new WeakSet();
var renderedItems = /* @__PURE__ */ new WeakMap();
var shownTicks = /* @__PURE__ */ new WeakMap();
var labeledTicks = /* @__PURE__ */ new WeakSet();
function renderRows(api, template) {
  return api.internal.all().map((item) => {
    const row = copy(template, "ui-waterfall-row", false);
    row.setAttribute("value", item.value);
    const header = copy(template, "ui-waterfall-row-header", false);
    if (item.children) {
      header.append(copy(template, "ui-waterfall-indicator"));
    }
    header.append(item.label);
    row.append(header, copy(template, "ui-waterfall-bar"));
    generated.add(row);
    return row;
  });
}
var own = (el) => Array.from(el.children).some((child) => !generated.has(child));
function renderTicks(el, instance) {
  const axes = Array.from(
    el.querySelectorAll("ui-waterfall-axis")
  ).filter((axis) => axis.closest(owner) === el && !own(axis));
  for (const axis of axes) {
    const max = Number(axis.getAttribute("max-ticks")) || void 0;
    const { ticks } = partState(
      instance.part("axis", { maxTicks: max })
    );
    const shown = ticks.map((tick) => `${tick.time}:${tick.label}`).join(",");
    if (shownTicks.get(axis) === shown) {
      continue;
    }
    shownTicks.set(axis, shown);
    axis.replaceChildren(
      ...ticks.map((tick) => {
        const child = axis.ownerDocument.createElement("ui-waterfall-tick");
        child.setAttribute("time", String(tick.time));
        child.textContent = tick.label;
        generated.add(child);
        return child;
      })
    );
  }
  for (const tick of el.querySelectorAll("ui-waterfall-tick")) {
    if (tick.closest(owner) !== el || generated.has(tick) || !labeledTicks.has(tick) && tick.childNodes.length) {
      continue;
    }
    labeledTicks.add(tick);
    const { label } = partState(
      instance.part("tick", { time: Number(tick.getAttribute("time")) })
    );
    if (tick.textContent !== label) {
      tick.textContent = label;
    }
  }
}
function defineWaterfallElements() {
  createParts(waterfall, {
    root: {
      tag: owner,
      display: "block",
      state: {
        value: {
          get: (api) => api.getValue(),
          set: (api, value) => api.setValue(value || null)
        },
        expanded: {
          get: (api) => api.getExpanded(),
          set: (api, value) => api.setExpanded(
            typeof value === "string" ? value.split(",").map((item) => item.trim()).filter(Boolean) : value ?? []
          )
        }
      },
      api: [
        "getValue",
        "setValue",
        "getExpanded",
        "setExpanded",
        "isExpanded",
        "expand",
        "collapse",
        "toggle",
        "expandAll",
        "collapseAll",
        "reveal",
        "focus"
      ],
      // Runs again whenever a property like `items` or `range` is set, so
      // rows are rebuilt only for new `items`.
      render(el, instance) {
        const api = instance.api;
        const items = api.internal.items();
        if (renderedItems.get(el) !== items) {
          renderedItems.set(el, items);
          for (const child of Array.from(el.children)) {
            if (generated.has(child) && child.localName === "ui-waterfall-row") {
              child.remove();
            }
          }
          if (!el.querySelector(":scope > ui-waterfall-row")) {
            el.append(...renderRows(api, templateOf(el)));
          }
        }
        const update = () => renderTicks(el, instance);
        update();
        const observer = new MutationObserver(update);
        observer.observe(el, {
          subtree: true,
          attributeFilter: ["max-ticks", "time"]
        });
        const unsubscribe = instance.subscribe(update);
        return () => {
          observer.disconnect();
          unsubscribe();
        };
      }
    },
    "header-row": { tag: "ui-waterfall-header-row", display: "block" },
    "column-header": { tag: "ui-waterfall-column-header", display: "block" },
    axis: { tag: "ui-waterfall-axis", display: "block" },
    tick: "ui-waterfall-tick",
    mark: "ui-waterfall-mark",
    row: { tag: "ui-waterfall-row", display: "block" },
    "row-header": { tag: "ui-waterfall-row-header", display: "block" },
    indicator: "ui-waterfall-indicator",
    cell: { tag: "ui-waterfall-cell", display: "block" },
    bar: { tag: "ui-waterfall-bar", display: "block" }
  });
}
export {
  defineWaterfallElements
};
