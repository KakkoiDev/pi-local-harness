// src/toggle.ts
import {
  toggle,
  toggleGroup
} from "@ui-sdk/core/toggle";
import { createParts, instanceOf, wrappedButton } from "./define-element.js";
var toolbarOf = (el) => () => instanceOf(
  el.parentElement?.closest("ui-toolbar")
)?.api.internal.scopeIn(
  !!el.parentElement?.closest(
    'ui-toolbar-group[disabled]:not([disabled="false"])'
  )
);
function defineToggleElements() {
  createParts(toggle, {
    root: {
      tag: "ui-toggle",
      target: wrappedButton,
      display: "contents",
      // Its group, the group's value and its toolbar come from the ones around
      // it, never properties.
      kinds: { group: null, groupValue: null, toolbar: null },
      options: (el) => ({
        // Read when needed, since the group may upgrade after the toggle.
        group: () => instanceOf(
          el.parentElement?.closest("ui-toggle-group")
        )?.api,
        toolbar: toolbarOf(el)
      }),
      state: {
        pressed: {
          get: (api) => api.isPressed(),
          set: (api, pressed) => api.internal.write(!!pressed)
        }
      },
      api: ["isPressed", "setPressed", "toggle", "focus"]
    },
    // An icon inside the toggle's button. Screen readers skip it.
    icon: "ui-toggle-icon"
  });
}
function defineToggleGroupElements() {
  createParts(toggleGroup, {
    root: {
      tag: "ui-toggle-group",
      self: "group",
      display: "block",
      defaults: { deselectable: true, loop: true },
      kinds: { toolbar: null },
      options: (el) => ({ toolbar: toolbarOf(el) }),
      state: {
        value: {
          get: (api) => api.getValue(),
          set: (api, value) => api.setValue(value ?? [])
        }
      },
      api: ["getValue", "setValue", "isPressed", "toggle", "focus"]
    }
  });
  defineToggleElements();
}
export {
  defineToggleElements,
  defineToggleGroupElements
};
