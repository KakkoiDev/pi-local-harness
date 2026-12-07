// src/command.ts
import {
  command
} from "@ui-sdk/core/command";
import { pageItems } from "@ui-sdk/core/renderer";
import { createParts, wrappedChild } from "./define-element.js";
import {
  copy,
  isGenerated,
  itemText,
  listAttribute,
  renderData,
  stashedEmpty,
  templateOf
} from "./list.js";
function defineCommandElements() {
  createParts(command, {
    root: {
      tag: "ui-command",
      display: "block",
      defaults: { autoHighlight: true, loop: true },
      // A filter function is a property; the attribute takes the named modes.
      properties: ["filter"],
      options: (el) => {
        const data = el;
        return {
          items: data.items,
          ...(typeof data.filter === "function" || data.filter === false) && {
            filter: data.filter
          }
        };
      },
      state: {
        value: {
          get: (api) => api.getValue(),
          set: (api, value) => api.setValue(value || null)
        },
        query: {
          get: (api) => api.getQuery(),
          set: (api, query) => api.setQuery(query ?? "")
        },
        pages: {
          get: (api) => api.getPages(),
          set: (api, pages) => api.setPages(
            typeof pages === "string" ? listAttribute(pages) : pages ?? []
          )
        }
      },
      api: [
        "getValue",
        "setValue",
        "getQuery",
        "setQuery",
        "getPages",
        "setPages",
        "push",
        "pop",
        "run",
        "focus"
      ],
      // Runs again whenever `items` is set. Data commands follow the text and the page.
      render(el, instance) {
        const target = el;
        renderCommands(target, instance.api);
        return instance.subscribe(() => renderCommands(target, instance.api));
      }
    },
    // A wrapper, so the field stays a real input.
    input: {
      tag: "ui-command-input",
      display: "contents",
      target: wrappedChild("input")
    },
    list: { tag: "ui-command-list", display: "block" },
    // Its text, with what the search matched in <mark>. It holds text only.
    "item-text": { tag: "ui-command-item-text", ...itemText },
    item: {
      tag: "ui-command-item",
      display: "block",
      // Whether it came from `items`, and the page it's on: null on a page
      // without a value, the first one.
      context: (el) => {
        const page = el.closest("ui-command-page");
        return {
          data: isGenerated(el),
          ...page && { inPage: page.getAttribute("value") }
        };
      },
      kinds: { data: null, inPage: null }
    },
    shortcut: {
      tag: "ui-command-shortcut",
      // Its own `shortcut`, else its command's.
      kinds: { shortcut: { kind: "string", from: "item" } }
    },
    // A wrapper that doesn't split the list for assistive technology.
    page: { tag: "ui-command-page", display: "contents" },
    // An icon inside a command. Screen readers and filtering skip it.
    "item-icon": "ui-command-item-icon",
    group: { tag: "ui-command-group", display: "block" },
    "group-label": { tag: "ui-command-group-label", display: "block" },
    separator: { tag: "ui-command-separator", display: "block" },
    empty: { tag: "ui-command-empty", ...stashedEmpty },
    status: { tag: "ui-command-status", display: "block" }
  });
}
function renderCommands(el, api) {
  if (!el.items) {
    return;
  }
  const template = templateOf(el);
  let list = el.querySelector(":scope > ui-command-list");
  if (!list) {
    list = copy(template, "ui-command-list", false);
    el.append(list);
  }
  const visible = api.internal.listbox.visibleData()?.list ?? pageItems(el.items, api.getPages()) ?? [];
  renderData(list, "ui-command", visible, template);
}
export {
  defineCommandElements
};
