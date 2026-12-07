// src/navigation-menu.ts
import {
  navigationMenu
} from "@ui-sdk/core/navigation-menu";
import {
  autoId,
  createParts,
  findContainer,
  findOwner,
  instanceOf
} from "./define-element.js";
var owner = "ui-navigation-menu";
var items = /* @__PURE__ */ new WeakMap();
function itemOf(el) {
  const item = el.closest("ui-navigation-menu-item");
  if (item) {
    items.set(el, item.getAttribute("value") ?? autoId(item));
  }
  return items.get(el);
}
function parentOf(el) {
  const content = el.parentElement?.closest(
    "ui-navigation-menu-content"
  );
  const item = content && itemOf(content);
  const api = content && instanceOf(findOwner(content, owner))?.api;
  return api && item ? { api, item } : void 0;
}
var portal = {
  slots: ["content", "viewport"],
  container(el, part) {
    const selector = el.getAttribute("container");
    const container = selector ? findContainer(el, selector) : null;
    if (part.slot === "viewport") {
      return container;
    }
    const api = instanceOf(el)?.api;
    const viewport = api?.internal.viewportElement();
    if (viewport && api?.internal.inViewport(String(part.props.value))) {
      return viewport;
    }
    return viewport ? null : container;
  }
};
function defineNavigationMenuElements() {
  createParts(navigationMenu, {
    root: {
      tag: owner,
      defaults: { openOnHover: true, closeOnSelect: true },
      display: "block",
      // `container="#id"` is a selector, and the menu a nested one sits in is never an attribute or a property.
      kinds: { container: "string", parent: null },
      // A nested menu closes with its parent, and the container is the adapter's.
      options: (el) => ({ parent: parentOf(el), container: void 0 }),
      // `value` is live: setting the property or the attribute opens that item, like a controller.
      state: {
        value: {
          get: (api) => api.getValue(),
          set: (api, value) => api.setValue(value || null)
        }
      },
      api: ["getValue", "setValue", "isOpen", "close", "focus"],
      portal,
      // A landmark, unless it's nested inside another menu's content.
      render(el, instance) {
        if (!el.hasAttribute("role") && !instance.get().nested) {
          el.setAttribute("role", "navigation");
        }
      }
    },
    list: {
      tag: "ui-navigation-menu-list",
      display: "block",
      render: (el) => el.setAttribute("role", "list")
    },
    item: {
      tag: "ui-navigation-menu-item",
      display: "block",
      render: (el) => el.setAttribute("role", "listitem")
    },
    // A wrapper, so the trigger stays a real button.
    trigger: {
      tag: "ui-navigation-menu-trigger",
      display: "contents",
      context: (el) => ({ value: itemOf(el) }),
      target: (el) => el.querySelector("button") ?? el.firstElementChild
    },
    // A block, so a closed content kept findable has a box for
    // `hidden="until-found"` to hide; an inline one would show its links. Not
    // shown, it's always `hidden`, which wins over any display.
    content: {
      tag: "ui-navigation-menu-content",
      display: "block",
      kinds: { container: null },
      context: (el) => ({ value: itemOf(el) })
    },
    // A wrapper, so the link stays a real link, or any element with as-child.
    link: {
      tag: "ui-navigation-menu-link",
      display: "contents",
      target: (el) => el.querySelector("a") ?? el.firstElementChild
    },
    // An icon inside a link. Screen readers skip it.
    "link-icon": "ui-navigation-menu-link-icon",
    viewport: {
      tag: "ui-navigation-menu-viewport",
      kinds: { container: null }
    },
    indicator: { tag: "ui-navigation-menu-indicator", display: "block" }
  });
}
export {
  defineNavigationMenuElements
};
