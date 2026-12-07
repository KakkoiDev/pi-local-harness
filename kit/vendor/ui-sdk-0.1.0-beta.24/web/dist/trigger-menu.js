// src/trigger-menu.ts
import {
  triggerMenu
} from "@ui-sdk/core/trigger-menu";
import { createParts, findOwner, instanceOf } from "./define-element.js";
import { copy, renderListItems, stashedEmpty, templateOf } from "./list.js";
import { popupKinds, popupPortal, popupState } from "./popup.js";
var owner = "ui-trigger-menu";
var automatic = /* @__PURE__ */ new WeakSet();
var automaticText = {
  render(el) {
    if (!el.childNodes.length) {
      automatic.add(el);
    }
  },
  context: (el) => ({ text: automatic.has(el) }),
  kinds: { text: null }
};
function defineTriggerMenuElements() {
  createParts(triggerMenu, {
    root: {
      tag: owner,
      defaults: { autoHighlight: true, loop: true, dismissible: true },
      display: "contents",
      kinds: popupKinds,
      options: (el) => {
        const menu = el;
        return {
          triggers: menu.triggers ?? [],
          // Nesting is the default: a menu inside a token input uses its editor.
          editor: menu.editor ?? tokenInputEditor(el),
          container: void 0
        };
      },
      state: popupState,
      api: [
        "isOpen",
        "setOpen",
        "open",
        "close",
        "getQuery",
        "getMatch",
        "insert",
        "focus"
      ],
      // The field's own `select`, for selected text, bubbles up here.
      events: { onSelect: "itemselect" },
      portal: popupPortal,
      // Data items follow the trigger, the level and the query.
      render(el, { api, subscribe }) {
        renderData(el, api);
        return subscribe(() => renderData(el, api));
      }
    },
    // A wrapper, so the field stays a real textarea or input.
    input: {
      tag: "ui-trigger-menu-input",
      display: "contents",
      // The field can sit inside a wrapper, like the SDK's own <ui-textarea>.
      target: (el) => el.querySelector("textarea, input") ?? el.firstElementChild
    },
    content: { tag: "ui-trigger-menu-content", kinds: popupKinds },
    list: { tag: "ui-trigger-menu-list", display: "block" },
    item: { tag: "ui-trigger-menu-item", display: "block" },
    // An icon inside a suggestion. Screen readers and filtering skip it.
    "item-icon": "ui-trigger-menu-item-icon",
    group: { tag: "ui-trigger-menu-group", display: "block" },
    "group-label": { tag: "ui-trigger-menu-group-label", display: "block" },
    separator: { tag: "ui-trigger-menu-separator", display: "block" },
    empty: { tag: "ui-trigger-menu-empty", ...stashedEmpty },
    // Without content, the status says the count and the keys.
    status: {
      tag: "ui-trigger-menu-status",
      display: "block",
      ...automaticText
    },
    // Without content, the hint shows the arguments to type.
    hint: { tag: "ui-trigger-menu-hint", ...automaticText }
  });
}
function tokenInputEditor(el) {
  return instanceOf(
    findOwner(el, "ui-token-input")
  )?.api.editor;
}
var generatedItems = /* @__PURE__ */ new WeakSet();
var rendered = /* @__PURE__ */ new WeakMap();
var contents = /* @__PURE__ */ new WeakMap();
function renderData(el, api) {
  const template = templateOf(el);
  let content = el.querySelector(":scope > ui-trigger-menu-content") ?? contents.get(el);
  if (!content) {
    content = copy(template, "ui-trigger-menu-content", false);
    content.append(copy(template, "ui-trigger-menu-list", false));
    el.append(content);
  }
  contents.set(el, content);
  const list = content.querySelector("ui-trigger-menu-list");
  if (!list) {
    return;
  }
  const own = Array.from(list.querySelectorAll("ui-trigger-menu-item")).some(
    (item) => {
      const group = item.closest("ui-trigger-menu-group");
      return !generatedItems.has(item) && !(group && generatedItems.has(group));
    }
  );
  const visible = api.internal.listbox.visibleData()?.list ?? [];
  if (own || rendered.get(list) === visible) {
    return;
  }
  rendered.set(list, visible);
  for (const child of Array.from(list.children)) {
    if (generatedItems.has(child)) {
      child.remove();
    }
  }
  const fresh = renderListItems(
    "ui-trigger-menu",
    visible,
    api.internal.keyOf,
    template
  );
  fresh.forEach((item) => generatedItems.add(item));
  list.prepend(...fresh);
}
export {
  defineTriggerMenuElements
};
