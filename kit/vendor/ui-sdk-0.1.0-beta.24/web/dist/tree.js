// src/tree.ts
import { tree } from "@ui-sdk/core/tree";
import { createParts } from "./define-element.js";
import { copy, element, listAttribute, templateOf } from "./list.js";
var owner = "ui-tree";
var generated = /* @__PURE__ */ new WeakMap();
function renderItems(items, checkable, template) {
  return items.map((item) => {
    const el = copy(template, "ui-tree-item", false);
    el.setAttribute("value", item.value);
    if (item.children !== void 0) {
      el.setAttribute("branch", "");
    }
    if (item.disabled) {
      el.setAttribute("disabled", "");
    }
    if (item.children) {
      el.append(copy(template, "ui-tree-item-indicator"));
    }
    if (checkable) {
      el.append(copy(template, "ui-tree-item-checkbox"));
    }
    const label = copy(template, "ui-tree-item-label");
    if (item.href) {
      const link = element(
        "a",
        { href: item.href, class: label.getAttribute("class") ?? void 0 },
        item.label
      );
      label.removeAttribute("class");
      label.setAttribute("as-child", "");
      label.replaceChildren(link);
    } else {
      label.textContent = item.label;
    }
    el.append(label);
    if (item.children) {
      const group = copy(template, "ui-tree-group", false);
      group.append(...renderItems(item.children, checkable, template));
      el.append(group);
    }
    return el;
  });
}
function defineTreeElements() {
  createParts(tree, {
    root: {
      tag: owner,
      defaults: { expandOnPress: true, focusableWhenDisabled: true },
      display: "block",
      // `action` listeners call `event.detail.waitUntil(promise)` to mark the item pending.
      options: (el) => {
        const data = el;
        const multiple = el.getAttribute("mode") === "multiple";
        const start = el.getAttribute("default-value") ?? el.getAttribute("value");
        return {
          items: data.items,
          paths: data.paths,
          ...start !== null && {
            defaultValue: multiple ? listAttribute(start) : start
          }
        };
      },
      state: {
        value: {
          get: (api) => api.getValue(),
          // A string lists values separated by commas with multiple selection.
          set: (api, value) => {
            const multiple = api.internal.mode() === "multiple";
            if (typeof value === "string") {
              return api.setValue(
                multiple ? listAttribute(value) : value || null
              );
            }
            api.setValue(value ?? (multiple ? [] : null));
          }
        },
        expanded: {
          get: (api) => api.getExpanded(),
          set: (api, value) => api.setExpanded(
            typeof value === "string" ? listAttribute(value) : value ?? []
          )
        },
        checked: {
          get: (api) => api.getChecked(),
          set: (api, value) => api.setChecked(
            typeof value === "string" ? listAttribute(value) : value ?? []
          )
        }
      },
      api: [
        "getExpanded",
        "setExpanded",
        "isExpanded",
        "expand",
        "collapse",
        "toggle",
        "expandAll",
        "collapseAll",
        "getValue",
        "setValue",
        "getChecked",
        "setChecked",
        "checkedState",
        "reveal",
        "focus"
      ],
      // Runs again whenever `items` or `paths` is set.
      render(el, { api }) {
        const focused = el.ownerDocument.activeElement?.closest("ui-tree-item");
        const keep = focused && el.contains(focused) ? focused.getAttribute("value") : null;
        generated.get(el)?.forEach((child) => child.remove());
        generated.delete(el);
        if (el.querySelector(":scope > ui-tree-item")) {
          return;
        }
        const items = api.internal.items();
        if (!items) {
          return;
        }
        const fresh = renderItems(
          items,
          el.hasAttribute("checkable"),
          templateOf(el)
        );
        generated.set(el, fresh);
        el.append(...fresh);
        if (keep !== null) {
          api.focus(keep);
        }
      }
    },
    // An item's parent is the item around it, and a group inside it makes it a branch.
    item: {
      tag: "ui-tree-item",
      display: "block",
      context: (el) => el.querySelector(":scope > ui-tree-group") ? { branch: true } : {}
    },
    label: "ui-tree-item-label",
    indicator: "ui-tree-item-indicator",
    checkbox: "ui-tree-item-checkbox",
    group: { tag: "ui-tree-group", display: "block" }
  });
}
export {
  defineTreeElements
};
