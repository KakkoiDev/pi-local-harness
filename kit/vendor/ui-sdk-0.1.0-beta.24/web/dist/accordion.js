// src/accordion.ts
import { accordion } from "@ui-sdk/core/accordion";
import { createParts, wrappedButton } from "./define-element.js";
var heading = ":scope > :is(h1, h2, h3, h4, h5, h6)";
function defineAccordionElements() {
  createParts(accordion, {
    root: {
      tag: "ui-accordion",
      display: "block",
      defaults: { collapsible: true },
      state: {
        value: {
          get: (api) => api.getValue(),
          set: (api, value) => api.setValue(value ?? [])
        }
      },
      api: [
        "getValue",
        "setValue",
        "isOpen",
        "open",
        "close",
        "toggle",
        "openAll",
        "closeAll",
        "focus"
      ]
    },
    // Fires `openchange` and `openchangecomplete` with the item's open state.
    item: { tag: "ui-accordion-item", display: "block" },
    // Binds to the heading inside it. Without one, the element is the heading.
    header: {
      tag: "ui-accordion-header",
      display: "block",
      target: (el) => el.querySelector(heading) ?? el,
      render(el) {
        if (el.querySelector(heading)) {
          return;
        }
        el.setAttribute("role", "heading");
        if (!el.hasAttribute("aria-level")) {
          el.setAttribute("aria-level", "3");
        }
      }
    },
    // A wrapper, so the trigger stays a real button with its built-in behavior.
    trigger: {
      tag: "ui-accordion-trigger",
      display: "contents",
      target: wrappedButton
    },
    panel: { tag: "ui-accordion-panel", display: "block" }
  });
}
export {
  defineAccordionElements
};
