// src/drawer.ts
import { drawer } from "@ui-sdk/core/drawer";
import { actionOf } from "./action.js";
import { createParts, wrappedButton } from "./define-element.js";
import {
  closesOnOutsidePress,
  popupApi,
  popupKinds,
  popupPortal,
  popupState,
  renderPopupTitle
} from "./popup.js";
var portal = { ...popupPortal, slots: ["backdrop", "viewport"] };
function defineDrawerElements() {
  createParts(drawer, {
    root: {
      tag: "ui-drawer",
      display: "contents",
      kinds: popupKinds,
      defaults: {
        modal: true,
        dismissible: true,
        closeOnOutsidePress: closesOnOutsidePress,
        expandOnScroll: true
      },
      properties: ["persistentElements"],
      // `portal` handles the `container` attribute, so core never gets it.
      options: () => ({ container: void 0 }),
      state: {
        ...popupState,
        snapPoint: {
          get: (api) => api.getSnapPoint(),
          set: (api, point) => api.setSnapPoint(point)
        }
      },
      api: [...popupApi, "getSnapPoint", "setSnapPoint"],
      portal
    },
    // With `for="drawer-id"`, it opens that drawer from anywhere on the page.
    trigger: {
      tag: "ui-drawer-trigger",
      display: "contents",
      target: wrappedButton
    },
    close: {
      tag: "ui-drawer-close",
      display: "contents",
      target: wrappedButton,
      context: (el) => el.hasAttribute("action") ? { action: actionOf(el) } : {}
    },
    shortcut: {
      tag: "ui-drawer-shortcut",
      context: (el) => ({
        shortcut: el.closest("ui-drawer-trigger")?.getAttribute("shortcut") ?? void 0
      })
    },
    backdrop: "ui-drawer-backdrop",
    viewport: "ui-drawer-viewport",
    content: {
      tag: "ui-drawer-content",
      kinds: popupKinds,
      render(el) {
        if (el.parentElement?.localName === "ui-drawer-viewport") {
          return;
        }
        const viewport = el.ownerDocument.createElement("ui-drawer-viewport");
        el.before(viewport);
        viewport.append(el);
      }
    },
    // The grabber wraps a button, like a trigger. Name the button, like aria-label="Resize".
    handle: {
      tag: "ui-drawer-handle",
      display: "contents",
      target: wrappedButton
    },
    // With `for="drawer-id"`, an element anywhere, like the page's shell, follows the drawer.
    outlet: { tag: "ui-drawer-outlet", display: "block" },
    title: {
      tag: "ui-drawer-title",
      display: "block",
      render: renderPopupTitle
    },
    description: {
      tag: "ui-drawer-description",
      display: "block",
      render(el) {
        if (!el.hasAttribute("as-child") && !el.hasAttribute("role")) {
          el.setAttribute("role", "paragraph");
        }
      }
    }
  });
}
export {
  defineDrawerElements
};
