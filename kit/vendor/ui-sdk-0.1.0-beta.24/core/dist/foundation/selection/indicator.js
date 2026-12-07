// src/foundation/selection/indicator.ts
import { layoutBox } from "../platform/layout.js";
function trackHover(options) {
  let hovered;
  let listened;
  const set = (item) => {
    if (item !== hovered) {
      hovered = item;
      options.onChange();
    }
  };
  const over = (event) => {
    if (event.pointerType === "touch" || !options.enabled()) {
      return;
    }
    const item = options.itemOf(event.target);
    if (item && !item.matches('[disabled], [aria-disabled="true"]')) {
      set(item);
    }
  };
  const leave = () => set(void 0);
  const stop = () => {
    listened?.removeEventListener("pointerover", over);
    listened?.removeEventListener("pointerleave", leave);
    listened = void 0;
  };
  return {
    hovered: () => options.enabled() && hovered && listened?.contains(hovered) ? hovered : void 0,
    listen() {
      const list = options.list() ?? void 0;
      if (list === listened) {
        return;
      }
      stop();
      hovered = void 0;
      list?.addEventListener("pointerover", over);
      list?.addEventListener("pointerleave", leave);
      listened = list;
    },
    stop
  };
}
function bindIndicator(options) {
  const update = () => {
    const list2 = options.list();
    if (list2?.checkVisibility?.() === false) {
      return;
    }
    const item = hover.hovered() ?? options.active();
    options.write(item && list2 ? layoutBox(item, list2) : void 0);
  };
  const hover = trackHover({
    list: options.list,
    itemOf: (target) => {
      const item = target.closest(options.itemSelector);
      return item && options.list()?.contains(item) ? item : void 0;
    },
    enabled: options.followHover,
    onChange: update
  });
  const observer = typeof ResizeObserver === "undefined" ? void 0 : new ResizeObserver(update);
  const observed = /* @__PURE__ */ new Set();
  const remeasure = () => {
    const list2 = options.list();
    const targets = new Set(
      list2 ? [list2, ...list2.querySelectorAll(options.itemSelector)] : []
    );
    for (const target of observed) {
      if (!targets.has(target)) {
        observed.delete(target);
        observer?.unobserve(target);
      }
    }
    for (const target of targets) {
      if (observed.has(target)) {
        continue;
      }
      observed.add(target);
      observer?.observe(target);
    }
    hover.listen();
    update();
  };
  const unsubscribe = options.subscribe(remeasure);
  const flips = typeof MutationObserver === "undefined" ? void 0 : new MutationObserver(update);
  const list = options.list();
  const root = list && (list.ownerDocument.documentElement ?? globalThis.document?.documentElement);
  if (root) {
    flips?.observe(root, { attributeFilter: ["dir"], subtree: true });
  }
  queueMicrotask(remeasure);
  return () => {
    unsubscribe();
    observer?.disconnect();
    flips?.disconnect();
    hover.stop();
  };
}
function directionBetween(from, to, orientation) {
  if (!from || !to) {
    return "none";
  }
  const [a, b] = orientation === "vertical" ? [from.top, to.top] : [from.left, to.left];
  if (b === a) {
    return "none";
  }
  if (orientation === "vertical") {
    return b > a ? "down" : "up";
  }
  return b > a ? "right" : "left";
}
export {
  bindIndicator,
  directionBetween,
  trackHover
};
