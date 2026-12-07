// src/password-input.ts
import {
  passwordInput
} from "@ui-sdk/core/password-input";
import { createParts, wrappedButton } from "./define-element.js";
var owner = "ui-password-input";
function definePasswordInputElements() {
  createParts(passwordInput, {
    root: {
      tag: owner,
      display: "block",
      options: (el) => {
        const input = el.querySelector("input");
        const defaultValue = el.getAttribute("default-value");
        if (input && defaultValue !== null && !input.hasAttribute("value")) {
          input.defaultValue = defaultValue;
        }
        return {
          controlId: input?.id || void 0,
          autoComplete: input?.getAttribute("autocomplete") ?? void 0
        };
      },
      // The input names them.
      kinds: { controlId: null, autoComplete: null },
      children: { control: (el) => el.querySelector("input") },
      // The options above read these from the input, and follow them.
      childProps: { attributes: ["autocomplete", "id"] },
      state: {
        value: {
          get: (api) => api.getValue(),
          set: (api, value) => api.setValue(value ?? "")
        },
        visible: {
          get: (api) => api.isVisible(),
          set: (api, visible) => api.setVisible(!!visible)
        }
      },
      api: [
        "getValue",
        "setValue",
        "clear",
        "isVisible",
        "setVisible",
        "toggleVisible",
        "focus"
      ]
    },
    toggle: {
      tag: "ui-password-input-toggle",
      display: "contents",
      target: wrappedButton
    }
  });
}
export {
  definePasswordInputElements
};
