// src/tooltip.ts
import { tooltip } from "@ui-sdk/core/tooltip";
import { createParts } from "./define-element.js";
import { popupApi, popupKinds, popupPortal, popupState } from "./popup.js";
var owner = "ui-tooltip";
function defineTooltipElements() {
  createParts(tooltip, {
    root: {
      tag: owner,
      display: "contents",
      defaults: { closeOnPress: true },
      kinds: popupKinds,
      // `portal` handles the `container` attribute, so core never gets it.
      options: () => ({ container: void 0 }),
      state: popupState,
      api: popupApi,
      // container="#id" renders the popup there.
      portal: popupPortal
    },
    // The trigger wraps the user's own button or link, so it stays one. Inside
    // another component's trigger, like <ui-menu-trigger>, it's the button deepest in.
    // With `for="tooltip-id"`, it shows that tooltip from anywhere on the page.
    trigger: {
      tag: "ui-tooltip-trigger",
      display: "contents",
      target: (el) => el.querySelector("button, a[href]") ?? el.firstElementChild
    },
    content: { tag: "ui-tooltip-content", kinds: popupKinds },
    arrow: { tag: "ui-tooltip-arrow", display: "block" },
    // Shows the tooltip's shortcut, or its own `shortcut`, when it has no text of its own.
    shortcut: "ui-tooltip-shortcut"
  });
}
export {
  defineTooltipElements
};
