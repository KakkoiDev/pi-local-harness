// src/hover-card.ts
import { hoverCard } from "@ui-sdk/core/hover-card";
import { createParts } from "./define-element.js";
import { popupApi, popupKinds, popupPortal, popupState } from "./popup.js";
var owner = "ui-hover-card";
function defineHoverCardElements() {
  createParts(hoverCard, {
    root: {
      tag: owner,
      display: "contents",
      kinds: popupKinds,
      // `portal` handles the `container` attribute, so core never gets it.
      options: () => ({ container: void 0 }),
      state: popupState,
      api: popupApi,
      // container="#id" renders the popup there.
      portal: popupPortal
    },
    // The trigger wraps the user's own link, so it stays one.
    // With `for="card-id"`, it opens that card from anywhere on the page.
    trigger: {
      tag: "ui-hover-card-trigger",
      display: "contents",
      target: (el) => el.querySelector("a[href], button") ?? el.firstElementChild
    },
    content: { tag: "ui-hover-card-content", kinds: popupKinds },
    arrow: { tag: "ui-hover-card-arrow", display: "block" }
  });
}
export {
  defineHoverCardElements
};
