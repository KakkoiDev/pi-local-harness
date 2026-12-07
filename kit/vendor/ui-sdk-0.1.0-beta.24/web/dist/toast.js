// src/toast.ts
import {
  createToaster as createCoreToaster,
  toast as coreToast,
  toastRegion
} from "@ui-sdk/core/toast";
import { actionOf } from "./action.js";
import { createParts, wrappedButton } from "./define-element.js";
var rendered = /* @__PURE__ */ new WeakMap();
var filled = /* @__PURE__ */ new WeakMap();
var dataCloses = /* @__PURE__ */ new WeakSet();
var latest = /* @__PURE__ */ new WeakMap();
var authorLabels = /* @__PURE__ */ new WeakMap();
var part = (tag) => document.createElement(tag);
function button(tag) {
  const wrapper = part(tag);
  const el = part("button");
  el.setAttribute("type", "button");
  wrapper.append(el);
  return wrapper;
}
function fromData() {
  const root = part("ui-toast");
  const content = part("div");
  content.append(part("ui-toast-title"), part("ui-toast-description"));
  root.append(content);
  const close = button("ui-toast-close");
  dataCloses.add(close);
  root.append(button("ui-toast-action"), close);
  return root;
}
function fromTemplate(template) {
  const root = template.content.cloneNode(true).querySelector("ui-toast");
  for (const close of root.querySelectorAll("ui-toast-close")) {
    const target = wrappedButton(close) ?? close;
    if (!target.childNodes.length && !["aria-label", "aria-labelledby", "title"].some(
      (name) => target.hasAttribute(name)
    )) {
      dataCloses.add(close);
    }
  }
  return root;
}
var cancelOf = (el) => (event, details) => {
  const root = el.closest("ui-toast");
  return root ? latest.get(root)?.cancel?.onCancel?.(event, details) : void 0;
};
function fill(root, toast2) {
  latest.set(root, toast2);
  const contents = [
    ["ui-toast-title", toast2.title],
    ["ui-toast-description", toast2.description],
    ["ui-toast-action", toast2.action?.label],
    ["ui-toast-close", toast2.cancel?.label]
  ];
  for (const [tag, content] of contents) {
    for (const el of root.querySelectorAll(tag)) {
      if (tag === "ui-toast-close" && !dataCloses.has(el)) {
        continue;
      }
      const target = tag === "ui-toast-action" || tag === "ui-toast-close" ? wrappedButton(el) ?? el : el;
      if (filled.has(target) ? filled.get(target) === content : target.childNodes.length) {
        continue;
      }
      el.hidden = content == null;
      target.replaceChildren(...content == null ? [] : [content]);
      filled.set(target, content);
    }
  }
}
function sync(region, instance, refresh = false) {
  const state = rendered.get(region);
  if (!state) {
    return;
  }
  const template = region.querySelector(":scope > template");
  const items = instance.get().items;
  const ids = new Set(items.map((item) => item.toast.id));
  for (const [id, el] of state.toasts) {
    if (!ids.has(id)) {
      state.toasts.delete(id);
      el.remove();
    }
  }
  let previous = null;
  for (const { toast: toast2 } of items) {
    let el = state.toasts.get(toast2.id);
    if (!el) {
      el = template ? fromTemplate(template) : fromData();
      el.setAttribute("toast", toast2.id);
      state.toasts.set(toast2.id, el);
    }
    if (refresh || latest.get(el) !== toast2) {
      fill(el, toast2);
      region.renderToast?.(toast2, el);
    }
    instance.api.internal.label(toast2.id);
    const next = previous ? previous.nextElementSibling : state.list.firstElementChild;
    if (next !== el) {
      state.list.insertBefore(el, next);
    }
    previous = el;
  }
}
function render(region, instance) {
  if (!rendered.has(region)) {
    const list = document.createElement("ol");
    list.setAttribute("data-slot", "toast-list");
    region.append(list);
    rendered.set(region, { list, toasts: /* @__PURE__ */ new Map() });
  }
  sync(region, instance, true);
  return instance.subscribe(() => sync(region, instance));
}
function defineToastElements() {
  createParts(toastRegion, {
    root: {
      tag: "ui-toast-region",
      self: "region",
      display: "block",
      // The region sets these itself: whether a host placed it, and its author's name.
      kinds: { placed: null, label: null },
      // Described on `UiToastRegionElement`.
      properties: ["renderToast"],
      options: (el) => {
        if (!authorLabels.has(el)) {
          authorLabels.set(el, el.getAttribute("aria-label") ?? void 0);
        }
        return {
          placed: !el.hosted,
          label: authorLabels.get(el)
        };
      },
      api: ["focus", "pause", "resume"],
      render: (el, instance) => render(el, instance)
    },
    toast: {
      tag: "ui-toast",
      // Each toast fills the root slot, since the region fills `region`.
      slot: "root",
      display: "block",
      context: (el) => ({
        id: el.getAttribute("toast") ?? void 0
      }),
      // In the region's list, each toast is an item of it.
      render: (el) => el.setAttribute("role", "listitem")
    },
    title: { tag: "ui-toast-title", display: "block" },
    description: { tag: "ui-toast-description", display: "block" },
    // Runs the toast's action. Without one, an `action` attribute fires a
    // cancelable `action` event; pass a Promise to `event.detail.waitUntil()` to
    // keep the toast open, and the button pending, until it settles.
    action: {
      tag: "ui-toast-action",
      defaults: { dismiss: true },
      display: "contents",
      target: wrappedButton,
      // Always present, so the toast's own action runs when there's no attribute.
      context: (el) => ({
        onAction: el.hasAttribute("action") ? actionOf(el) : void 0
      })
    },
    // Closes the toast. With an `action` attribute, fires `action` first, like the action part.
    close: {
      tag: "ui-toast-close",
      display: "contents",
      target: wrappedButton,
      context: (el) => ({
        action: dataCloses.has(el) ? cancelOf(el) : el.hasAttribute("action") ? actionOf(el) : void 0
      })
    }
  });
}
var toast = coreToast;
var createToaster = createCoreToaster;
export {
  createToaster,
  defineToastElements,
  toast
};
