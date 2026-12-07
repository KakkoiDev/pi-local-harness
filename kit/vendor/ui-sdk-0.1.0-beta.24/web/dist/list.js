// src/list.ts
import { flattenData, itemKey } from "@ui-sdk/core/renderer";
var templateOf = (el) => el?.querySelector(":scope > template") ?? null;
function copy(template, tagName, deep = true) {
  const model = template?.content.querySelector(tagName);
  return model ? model.cloneNode(deep) : document.createElement(tagName);
}
function element(tagName, attributes = {}, text, template) {
  const el = copy(template, tagName);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === void 0 || value === false) {
      continue;
    }
    el.setAttribute(name, value === true ? "" : value);
  }
  if (text) {
    const slot = el.querySelector(`${tagName}-text`);
    if (slot) {
      slot.textContent = text;
    } else {
      el.prepend(text);
    }
  }
  return el;
}
function listAttribute(value) {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}
var itemText = {
  context: (el) => ({
    text: el.textContent || (el.parentElement?.closest(el.localName.replace(/-text$/, ""))?.getAttribute("label") ?? ""),
    write: true
  }),
  kinds: { text: null, write: null }
};
var stashedEmpty = {
  display: "block",
  context: () => ({ stash: true }),
  kinds: { stash: null }
};
function renderListItems(prefix, items, toKey = (value) => String(value), template) {
  return items.map((entry) => {
    if (typeof entry === "string") {
      return element(
        `${prefix}-item`,
        { value: entry, label: entry },
        entry,
        template
      );
    }
    if ("type" in entry && entry.type === "separator") {
      return element(`${prefix}-separator`, {}, "", template);
    }
    if ("type" in entry && entry.type === "group") {
      const group = copy(template, `${prefix}-group`, false);
      if (entry.label) {
        group.append(
          element(`${prefix}-group-label`, {}, entry.label, template)
        );
      }
      group.append(...renderListItems(prefix, entry.items, toKey, template));
      return group;
    }
    const data = entry;
    const el = element(
      `${prefix}-item`,
      { value: toKey(data.value), label: data.label, disabled: data.disabled },
      data.label,
      template
    );
    if (data.keywords) {
      el.setAttribute("keywords", data.keywords.join(","));
    }
    if (data.shortcut) {
      el.setAttribute("shortcut", data.shortcut);
    }
    return el;
  });
}
function valuesOf(keys, items, itemToValue) {
  if (!items) {
    return keys;
  }
  const byKey = new Map(
    flattenData(items, (value) => itemKey(value, itemToValue)).map((entry) => [
      entry.key,
      entry
    ])
  );
  return keys.map((key) => byKey.get(key)?.value ?? key);
}
function adoptDefaultValue(el, items, api) {
  const start = el.getAttribute("default-value") ?? el.getAttribute("value");
  if (start === null || !items || !api) {
    return;
  }
  const multiple = el.hasAttribute("multiple") && el.getAttribute("multiple") !== "false";
  const keys = multiple ? listAttribute(start) : [start];
  const current = api.getValue();
  const named = multiple ? Array.isArray(current) && current.length === keys.length && current.every((value, index) => value === keys[index]) : current === keys[0];
  if (!named) {
    return;
  }
  const values = valuesOf(keys, items, api.internal.options().itemToValue);
  if (values.every((value, index) => value === keys[index])) {
    return;
  }
  api.internal.adoptValue(multiple ? values : values[0]);
}
var generatedItems = /* @__PURE__ */ new WeakSet();
var renderedData = /* @__PURE__ */ new WeakMap();
var isGenerated = (el) => generatedItems.has(el);
function renderData(list, prefix, visible, template, toKey) {
  const own = Array.from(list.querySelectorAll(`${prefix}-item`)).some(
    (item) => !generatedItems.has(item)
  );
  if (!own && renderedData.get(list) === visible) {
    return;
  }
  if (own) {
    for (const child of Array.from(list.children)) {
      if (generatedItems.has(child)) {
        child.remove();
      }
    }
    renderedData.delete(list);
    return;
  }
  renderedData.set(list, visible);
  const fresh = renderListItems(prefix, visible, toKey, template);
  for (const el of fresh) {
    generatedItems.add(el);
    el.querySelectorAll(`${prefix}-item`).forEach(
      (item) => generatedItems.add(item)
    );
  }
  placeItems(list, fresh, isGenerated, `${prefix}-select-all`);
}
var madeFrom = /* @__PURE__ */ new WeakMap();
function placeItems(list, fresh, owned, selectAll) {
  const kept = /* @__PURE__ */ new Map();
  for (const child of list.children) {
    const made = madeFrom.get(child);
    if (made !== void 0 && owned(child) && !kept.has(made)) {
      kept.set(made, child);
    }
  }
  const items = fresh.map((el) => {
    const made = el.outerHTML;
    const old = kept.get(made);
    if (old) {
      kept.delete(made);
      return old;
    }
    madeFrom.set(el, made);
    return el;
  });
  const wanted = new Set(items);
  for (const child of Array.from(list.children)) {
    if (owned(child) && !wanted.has(child)) {
      child.remove();
    }
  }
  const current = Array.from(list.children).filter(owned);
  const end = Array.from(list.children).find(
    (child) => !owned(child) && child.localName !== selectAll
  ) ?? null;
  const placed = /* @__PURE__ */ new Set();
  let at = 0;
  for (const el of items) {
    while (current[at] && placed.has(current[at])) {
      at++;
    }
    if (current[at] === el) {
      at++;
    } else {
      list.insertBefore(el, current[at] ?? end);
    }
    placed.add(el);
  }
}
export {
  adoptDefaultValue,
  copy,
  element,
  isGenerated,
  itemText,
  listAttribute,
  placeItems,
  renderData,
  renderListItems,
  stashedEmpty,
  templateOf,
  valuesOf
};
