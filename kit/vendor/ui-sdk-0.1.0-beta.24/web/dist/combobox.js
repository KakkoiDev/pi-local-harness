// src/combobox.ts
import {
  combobox
} from "@ui-sdk/core/combobox";
import {
  comboboxChips,
  comboboxCreate,
  comboboxItemIcons,
  comboboxSelectAll,
  selectAllKey
} from "@ui-sdk/core/renderer";
import { autoId, createParts, findOwner, wrappedChild } from "./define-element.js";
import {
  adoptDefaultValue,
  copy,
  element,
  itemText,
  listAttribute,
  placeItems,
  renderListItems,
  stashedEmpty,
  templateOf,
  valuesOf
} from "./list.js";
import { popupKinds, popupState, sheetInputPortal } from "./popup.js";
var owner = "ui-combobox";
var generated = /* @__PURE__ */ new WeakMap();
var renderedChip = /* @__PURE__ */ new WeakSet();
var automaticCreate = /* @__PURE__ */ new WeakSet();
var automaticOverflow = /* @__PURE__ */ new WeakSet();
function defineComboboxElements() {
  createParts(combobox, {
    root: {
      tag: owner,
      defaults: { loop: true, dismissible: true },
      formAssociated: true,
      display: "contents",
      kinds: popupKinds,
      // A filter function is a property; the attribute takes the named modes.
      properties: ["filter"],
      options: (el) => {
        const data = el;
        const multiple = el.hasAttribute("multiple") && el.getAttribute("multiple") !== "false";
        const start = el.getAttribute("default-value") ?? el.getAttribute("value");
        const items = data.items;
        const toValues = (keys) => valuesOf(keys, items, data.itemToValue);
        return {
          items,
          ...(typeof data.filter === "function" || data.filter === false) && {
            filter: data.filter
          },
          itemToValue: data.itemToValue,
          itemToLabel: data.itemToLabel,
          isItemEqualToValue: data.isItemEqualToValue,
          container: void 0,
          ...start !== null && {
            defaultValue: multiple ? toValues(listAttribute(start)) : toValues([start])[0]
          }
        };
      },
      state: {
        value: {
          get: (api) => api.getValue(),
          // A string names items by key, comma-separated with multiple.
          set: (api, value) => {
            if (typeof value !== "string") {
              return api.setValue(value);
            }
            const keys = api.internal.options().multiple ? listAttribute(value) : [value];
            const found = keys.map(
              (key) => api.internal.listbox.valueOf(key) ?? key
            );
            api.setValue(
              api.internal.options().multiple ? found : found[0] ?? null
            );
          }
        },
        query: {
          get: (api) => api.getQuery(),
          set: (api, query) => api.setQuery(query ?? "")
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
        "getQuery",
        "setQuery",
        "focus"
      ],
      // container="#id" renders the list there. As a sheet, the list sits in a
      // viewport there and the input moves into its header.
      portal: sheetInputPortal("ui-combobox-viewport"),
      // Runs again whenever `items` is set.
      render(el, { api, subscribe }) {
        const target = el;
        adoptDefaultValue(el, target.items, api);
        renderChips(target, api, { force: true });
        if (target.items || generated.has(el)) {
          renderData(target, api);
        }
        return subscribe(() => {
          renderChips(target, api);
          if (target.items || generated.has(el)) {
            renderData(target, api);
          }
        });
      }
    },
    label: { tag: "ui-combobox-label", display: "block" },
    // A wrapper, so the input stays a real input.
    input: {
      tag: "ui-combobox-input",
      display: "contents",
      target: wrappedChild("input")
    },
    trigger: {
      tag: "ui-combobox-trigger",
      display: "contents",
      target: wrappedChild("button")
    },
    clear: {
      tag: "ui-combobox-clear",
      display: "contents",
      target: wrappedChild("button")
    },
    content: { tag: "ui-combobox-content", kinds: popupKinds },
    list: { tag: "ui-combobox-list", display: "block" },
    item: { tag: "ui-combobox-item", display: "block", properties: ["value"] },
    "item-indicator": "ui-combobox-item-indicator",
    // An icon inside an item. Screen readers and filtering skip it.
    "item-icon": { tag: "ui-combobox-item-icon", feature: comboboxItemIcons },
    // The selected item's icon, copied from its <ui-combobox-item-icon>, like next to the input.
    "value-icon": { tag: "ui-combobox-value-icon", feature: comboboxItemIcons },
    group: { tag: "ui-combobox-group", display: "block" },
    "group-label": { tag: "ui-combobox-group-label", display: "block" },
    separator: { tag: "ui-combobox-separator", display: "block" },
    // Without content, it offers to create the text: Create “…”. Listen for `create`.
    create: {
      tag: "ui-combobox-create",
      display: "block",
      feature: comboboxCreate,
      render(el) {
        if (!el.childNodes.length) {
          automaticCreate.add(el);
        }
      },
      kinds: { text: null },
      context: (el) => ({
        onCreate: (query) => created(el, query),
        text: automaticCreate.has(el)
      })
    },
    empty: { tag: "ui-combobox-empty", ...stashedEmpty },
    status: { tag: "ui-combobox-status", display: "block" },
    chips: {
      tag: "ui-combobox-chips",
      feature: comboboxChips,
      display: "block"
    },
    chip: { tag: "ui-combobox-chip", feature: comboboxChips, display: "block" },
    // "+2 more" once chips don't fit on the chips' line. Rendering it turns collapsing on.
    "chips-overflow": {
      tag: "ui-combobox-chips-overflow",
      feature: comboboxChips,
      render(el) {
        if (!el.childNodes.length) {
          automaticOverflow.add(el);
        }
      },
      context: (el) => ({ text: automaticOverflow.has(el) }),
      kinds: { text: null }
    },
    // Its text, with what the input's text matched in <mark>. It holds text only.
    "item-text": { tag: "ui-combobox-item-text", ...itemText },
    // Selects every item that matches, in its <ui-combobox-group> or in the whole list.
    "select-all": {
      tag: "ui-combobox-select-all",
      display: "block",
      feature: comboboxSelectAll,
      context: (el) => {
        const group = el.closest("ui-combobox-group");
        return { id: selectAllKey(group ? autoId(group) : void 0) };
      }
    },
    "chip-remove": {
      tag: "ui-combobox-chip-remove",
      feature: comboboxChips,
      display: "contents",
      target: wrappedChild("button"),
      context: (el) => ({
        value: el.closest("ui-combobox-chip")?.getAttribute("value") ?? ""
      })
    },
    arrow: { tag: "ui-combobox-arrow", display: "block" }
  });
}
function created(el, query) {
  let pending;
  (findOwner(el, owner) ?? el).dispatchEvent(
    new CustomEvent("create", {
      composed: true,
      detail: {
        value: query,
        waitUntil: (promise) => pending = promise
      }
    })
  );
  return pending;
}
var renderedChips = /* @__PURE__ */ new WeakMap();
function renderChips(el, api, { force = false, settled = false } = {}) {
  const chips = el.querySelector("ui-combobox-chips");
  if (!chips) {
    return;
  }
  const all = Array.from(
    chips.querySelectorAll("ui-combobox-chip")
  );
  if (all.some((chip) => !renderedChip.has(chip))) {
    for (const chip of all) {
      if (renderedChip.has(chip)) {
        chip.remove();
      }
    }
    renderedChips.delete(chips);
    return;
  }
  const children = all.filter((chip) => chip.parentElement === chips);
  const value = api.getValue();
  const { selection } = api.internal;
  const values = selection.values();
  const labels = values.map((selected) => api.internal.labelOf(selected));
  const last = renderedChips.get(chips);
  const joined = labels.join("\n");
  if (!force && last && last.value === value && last.labels === joined) {
    return;
  }
  const keys = selection.keys();
  const kept = new Set(keys);
  const existing = new Map(
    children.map((chip) => [chip.getAttribute("value"), chip])
  );
  if (!settled && keys.some((key) => !existing.has(key))) {
    return void queueMicrotask(
      () => renderChips(el, api, { force, settled: true })
    );
  }
  renderedChips.set(chips, { value, labels: joined });
  for (const [key, chip] of existing) {
    if (!kept.has(key ?? "")) {
      chip.remove();
    }
  }
  const input = chips.querySelector(":scope > ui-combobox-chips-overflow") ?? chips.querySelector("ui-combobox-input");
  for (const [index, key] of keys.entries()) {
    let chip = existing.get(key);
    if (!chip) {
      chip = copy(templateOf(el), "ui-combobox-chip");
      renderedChip.add(chip);
      chip.setAttribute("value", key);
      if (!chip.querySelector(":scope > ui-combobox-chip-remove")) {
        const remove = element("ui-combobox-chip-remove");
        remove.append(element("button", { type: "button" }, "\xD7"));
        chip.append(remove);
      }
      chip.prepend(document.createTextNode(""));
    }
    const label = labels[index];
    const text = chip.firstChild;
    if (text?.nodeType === Node.TEXT_NODE && text.textContent !== label) {
      text.textContent = label;
    }
    chip.querySelector(":scope > ui-combobox-chip-remove > button")?.setAttribute("aria-label", `Remove ${label}`);
    chips.insertBefore(chip, input);
  }
}
var generatedItems = /* @__PURE__ */ new WeakSet();
var markupLists = /* @__PURE__ */ new WeakMap();
var rendered = /* @__PURE__ */ new WeakMap();
function renderData(el, api) {
  const { items } = el;
  const content = generated.get(el);
  if (!items) {
    content?.remove();
    generated.delete(el);
    return;
  }
  const visible = api.internal.listbox.visibleData()?.list ?? items;
  const toKey = api.internal.keyOf;
  const markup = [...el.querySelectorAll("ui-combobox-content")].find(
    (found) => found !== content && found.closest("ui-combobox") === el
  );
  if (markup && !markupLists.has(el)) {
    markupLists.set(el, markup.querySelector("ui-combobox-list"));
  }
  const list = markupLists.has(el) ? markupLists.get(el) ?? null : content?.querySelector("ui-combobox-list") ?? null;
  if (markupLists.has(el) && !list) {
    return;
  }
  if (list) {
    if (!markup && !content && !list.isConnected) {
      return;
    }
    const own = Array.from(list.querySelectorAll("ui-combobox-item")).some(
      (item) => !generatedItems.has(item)
    );
    if (own) {
      for (const child of Array.from(list.children)) {
        if (generatedItems.has(child)) {
          child.remove();
        }
      }
      rendered.delete(list);
      return;
    }
    if (rendered.get(list) === visible) {
      return;
    }
    rendered.set(list, visible);
    const fresh2 = renderListItems("ui-combobox", visible, toKey, templateOf(el));
    for (const item of fresh2) {
      generatedItems.add(item);
      item.querySelectorAll("ui-combobox-item").forEach((nested) => generatedItems.add(nested));
    }
    placeItems(
      list,
      fresh2,
      (child) => generatedItems.has(child),
      "ui-combobox-select-all"
    );
    return;
  }
  const template = templateOf(el);
  const created2 = copy(template, "ui-combobox-content", false);
  const fresh = copy(template, "ui-combobox-list", false);
  created2.append(fresh);
  generated.set(el, created2);
  el.append(created2);
  renderData(el, api);
}
export {
  defineComboboxElements
};
