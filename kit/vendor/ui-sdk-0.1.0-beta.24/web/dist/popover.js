// src/popover.ts
import { popover } from "@ui-sdk/core/popover";
import { createParts, wrappedButton } from "./define-element.js";
import {
  popupApi,
  popupKinds,
  popupState,
  renderPopupTitle,
  sheetPortal
} from "./popup.js";
var owner = "ui-popover";
function definePopoverElements() {
  createParts(popover, {
    root: {
      tag: owner,
      display: "contents",
      defaults: { dismissible: true },
      kinds: popupKinds,
      // `portal` handles the `container` attribute, so core never gets it.
      options: () => ({ container: void 0 }),
      state: popupState,
      api: popupApi,
      // container="#id" renders the popup there, and a sheet's viewport with it.
      portal: sheetPortal("ui-popover-viewport")
    },
    // With `for="popover-id"`, it opens that popover from anywhere on the page.
    trigger: {
      tag: "ui-popover-trigger",
      display: "contents",
      target: wrappedButton
    },
    close: {
      tag: "ui-popover-close",
      display: "contents",
      target: wrappedButton
    },
    // Shows the shortcut of the trigger it's in, or its own `shortcut`, when it has no text of its own.
    shortcut: {
      tag: "ui-popover-shortcut",
      context: (el) => ({
        shortcut: el.closest("ui-popover-trigger")?.getAttribute("shortcut") ?? void 0
      })
    },
    content: { tag: "ui-popover-content", kinds: popupKinds },
    title: {
      tag: "ui-popover-title",
      display: "block",
      render: renderPopupTitle
    },
    description: {
      tag: "ui-popover-description",
      display: "block",
      // A paragraph, like the p other frameworks render.
      render(el) {
        if (!el.hasAttribute("as-child") && !el.hasAttribute("role")) {
          el.setAttribute("role", "paragraph");
        }
      }
    },
    arrow: { tag: "ui-popover-arrow", display: "block" }
  });
}
export {
  definePopoverElements
};
