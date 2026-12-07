// src/pagination.ts
import { pagination } from "@ui-sdk/core/pagination";
import { createParts, wrappedButton } from "./define-element.js";
import { element } from "./list.js";
var owner = "ui-pagination";
function definePaginationElements() {
  createParts(pagination, {
    root: {
      tag: owner,
      display: "block",
      state: {
        page: {
          get: (api) => api.getPage(),
          set: (api, page) => api.setPage(Number(page))
        }
      },
      api: [
        "getPage",
        "getPageCount",
        "setPage",
        "next",
        "previous",
        "first",
        "last"
      ],
      // Lists follow the range.
      render(el, { api, subscribe }) {
        const render = () => renderLists(el, api);
        render();
        queueMicrotask(render);
        return subscribe(render);
      }
    },
    list: { tag: "ui-pagination-list", display: "block" },
    item: { tag: "ui-pagination-item", display: "block" },
    link: {
      tag: "ui-pagination-link",
      display: "contents",
      target: wrappedButton
    },
    previous: {
      tag: "ui-pagination-previous",
      display: "contents",
      target: wrappedButton
    },
    next: {
      tag: "ui-pagination-next",
      display: "contents",
      target: wrappedButton
    },
    first: {
      tag: "ui-pagination-first",
      display: "contents",
      target: wrappedButton
    },
    last: {
      tag: "ui-pagination-last",
      display: "contents",
      target: wrappedButton
    },
    ellipsis: { tag: "ui-pagination-ellipsis", display: "block" }
  });
}
var renderedItems = /* @__PURE__ */ new WeakMap();
var itemOf = /* @__PURE__ */ new WeakMap();
function createEntry(list, item) {
  const isPage = typeof item === "number";
  const template = list.querySelector(
    isPage ? ":scope > template:not([data-ellipsis])" : ":scope > template[data-ellipsis]"
  );
  const copy = template?.content.firstElementChild?.cloneNode(true);
  if (!isPage) {
    if (copy) {
      return copy;
    }
    const entry = element("ui-pagination-item");
    entry.append(element("ui-pagination-ellipsis", {}, "\u2026"));
    return entry;
  }
  if (!copy) {
    return void 0;
  }
  const link = copy.localName === "ui-pagination-link" ? copy : copy.querySelector("ui-pagination-link");
  link?.setAttribute("page", String(item));
  const content = link && wrappedButton(link);
  if (content && !content.textContent?.trim()) {
    content.textContent = String(item);
  }
  return copy;
}
function renderLists(el, api) {
  const items = api.internal.items();
  for (const list of el.querySelectorAll("ui-pagination-list")) {
    const templates = list.querySelectorAll(":scope > template");
    if (list.closest(owner) !== el || !templates.length || renderedItems.get(list) === items) {
      continue;
    }
    renderedItems.set(list, items);
    const existing = /* @__PURE__ */ new Map();
    for (const child of [...list.children]) {
      const item = itemOf.get(child);
      if (item === void 0) {
        continue;
      }
      if (items.includes(item)) {
        existing.set(item, child);
      } else {
        child.remove();
      }
    }
    let previous = templates[templates.length - 1];
    for (const item of items) {
      const entry = existing.get(item) ?? createEntry(list, item);
      if (!entry) {
        continue;
      }
      itemOf.set(entry, item);
      if (previous.nextElementSibling !== entry) {
        previous.after(entry);
      }
      previous = entry;
    }
  }
}
export {
  definePaginationElements
};
