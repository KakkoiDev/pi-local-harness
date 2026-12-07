// src/autocomplete.ts
import {
  autocomplete
} from "@ui-sdk/core/autocomplete";
import { createParts, wrappedChild } from "./define-element.js";
import { copy, itemText, renderData, stashedEmpty, templateOf } from "./list.js";
import { popupKinds, popupState, sheetInputPortal } from "./popup.js";
var owner = "ui-autocomplete";
var lists = /* @__PURE__ */ new WeakMap();
function defineAutocompleteElements() {
  createParts(autocomplete, {
    root: {
      tag: owner,
      defaults: { loop: true, dismissible: true },
      display: "contents",
      kinds: popupKinds,
      // A filter function is a property; the attribute takes the named modes.
      properties: ["filter"],
      options: (el) => {
        const data = el;
        return {
          items: data.items,
          ...(typeof data.filter === "function" || data.filter === false) && {
            filter: data.filter
          },
          container: void 0,
          onSubmit: (value, { event }) => submitted(el, value, event)
        };
      },
      state: {
        value: {
          get: (api) => api.getValue(),
          set: (api, value) => api.setValue(value ?? "")
        },
        ...popupState
      },
      api: [
        "isOpen",
        "setOpen",
        "open",
        "close",
        "toggle",
        "getValue",
        "setValue",
        "clear",
        "getHighlighted",
        "highlight",
        "focus"
      ],
      // container="#id" renders the suggestions there. As a sheet, they sit in a
      // viewport there and the field moves into its header.
      portal: sheetInputPortal("ui-autocomplete-viewport"),
      // Runs again whenever `items` is set. Data suggestions follow the text.
      render(el, instance) {
        const target = el;
        renderSuggestions(target, instance.api);
        return instance.subscribe(() => renderSuggestions(target, instance.api));
      }
    },
    label: { tag: "ui-autocomplete-label", display: "block" },
    // Wrappers, so the field stays a real input and the buttons real buttons.
    input: {
      tag: "ui-autocomplete-input",
      display: "contents",
      target: wrappedChild("input")
    },
    trigger: {
      tag: "ui-autocomplete-trigger",
      display: "contents",
      target: wrappedChild("button")
    },
    clear: {
      tag: "ui-autocomplete-clear",
      display: "contents",
      target: wrappedChild("button")
    },
    content: { tag: "ui-autocomplete-content", kinds: popupKinds },
    list: { tag: "ui-autocomplete-list", display: "block" },
    item: { tag: "ui-autocomplete-item", display: "block" },
    // Its text, with what the field's text matched in <mark>. It holds text only.
    "item-text": { tag: "ui-autocomplete-item-text", ...itemText },
    // An icon inside a suggestion. Screen readers and filtering skip it.
    "item-icon": "ui-autocomplete-item-icon",
    group: { tag: "ui-autocomplete-group", display: "block" },
    "group-label": { tag: "ui-autocomplete-group-label", display: "block" },
    separator: { tag: "ui-autocomplete-separator", display: "block" },
    empty: { tag: "ui-autocomplete-empty", ...stashedEmpty },
    status: { tag: "ui-autocomplete-status", display: "block" },
    arrow: { tag: "ui-autocomplete-arrow", display: "block" }
  });
}
function submitted(el, value, event) {
  const submit = new CustomEvent("submit", {
    cancelable: true,
    composed: true,
    detail: { value }
  });
  if (!el.dispatchEvent(submit)) {
    event?.preventDefault();
  }
}
function renderSuggestions(el, api) {
  if (!el.items) {
    return;
  }
  const template = templateOf(el);
  let list = lists.get(el) ?? [
    ...el.querySelectorAll("ui-autocomplete-content ui-autocomplete-list")
  ].find((found) => found.closest("ui-autocomplete") === el);
  if (!list) {
    const created = copy(template, "ui-autocomplete-content", false);
    list = copy(template, "ui-autocomplete-list", false);
    created.append(list);
    el.append(created);
  }
  lists.set(el, list);
  const visible = api.internal.listbox.visibleData()?.list ?? el.items;
  renderData(list, "ui-autocomplete", visible, template);
}
export {
  defineAutocompleteElements
};
