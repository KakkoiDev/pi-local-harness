// src/resizable.ts
import { resizable } from "@ui-sdk/core/resizable";
import { createParts } from "./define-element.js";
function defineResizableElements() {
  createParts(resizable, {
    root: {
      tag: "ui-resizable",
      display: "block",
      // `layout` is live: setting the property or the attribute resizes the
      // panels, like the controller, without `layoutchange`. A layout can't be
      // cleared, so removing the attribute leaves the panels where they are.
      state: {
        layout: {
          get: (api) => api.getLayout(),
          set: (api, layout) => {
            if (Array.isArray(layout)) {
              api.setLayout(layout);
            }
          }
        }
      },
      api: [
        "getLayout",
        "setLayout",
        "collapse",
        "expand",
        "resize",
        "isCollapsed"
      ]
    },
    panel: {
      tag: "ui-resizable-panel",
      display: "block",
      // Its `id` keys its size in a saved layout.
      kinds: { id: "string" }
    },
    handle: { tag: "ui-resizable-handle", display: "block" }
  });
}
export {
  defineResizableElements
};
