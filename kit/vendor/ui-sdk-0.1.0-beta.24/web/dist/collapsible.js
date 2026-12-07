// src/collapsible.ts
import { collapsible } from "@ui-sdk/core/collapsible";
import { createParts, wrappedButton } from "./define-element.js";
function defineCollapsibleElements() {
  createParts(collapsible, {
    root: {
      tag: "ui-collapsible",
      display: "block",
      state: {
        open: {
          get: (api) => api.isOpen(),
          set: (api, open) => api.setOpen(!!open)
        }
      },
      api: ["isOpen", "setOpen", "open", "close", "toggle", "focus"]
    },
    // A wrapper, so the trigger stays a real button with its built-in behavior.
    trigger: {
      tag: "ui-collapsible-trigger",
      display: "contents",
      target: wrappedButton
    },
    panel: { tag: "ui-collapsible-panel", display: "block" }
  });
}
export {
  defineCollapsibleElements
};
