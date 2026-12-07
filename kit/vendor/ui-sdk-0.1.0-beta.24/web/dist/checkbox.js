// src/checkbox.ts
import {
  checkbox,
  checkboxGroup
} from "@ui-sdk/core/checkbox";
import { switchPrimitive } from "@ui-sdk/core/switch";
import { createParts, instanceOf } from "./define-element.js";
var toggleApi = [
  "getChecked",
  "setChecked",
  "toggle",
  "focus"
];
function defineCheckboxElements() {
  createParts(checkbox, {
    root: {
      tag: "ui-checkbox",
      formAssociated: true,
      // Its group and the group's value come from the one around it, never
      // an attribute or a property.
      kinds: { group: null, groupValue: null },
      options: (el) => ({
        // Read when needed, since the group may upgrade after the checkbox.
        group: () => instanceOf(
          el.parentElement?.closest("ui-checkbox-group")
        )?.api
      }),
      state: {
        checked: {
          get: (api) => api.getChecked(),
          set: (api, checked) => api.internal.write(checked)
        }
      },
      api: toggleApi
    },
    indicator: "ui-checkbox-indicator"
  });
}
function defineCheckboxGroupElements() {
  createParts(checkboxGroup, {
    root: {
      tag: "ui-checkbox-group",
      self: "group",
      display: "block",
      formAssociated: true,
      state: {
        value: {
          get: (api) => api.getValue(),
          set: (api, value) => api.setValue(value ?? [])
        }
      },
      api: ["getValue", "setValue", "focus"]
    }
  });
}
function defineSwitchElements() {
  createParts(switchPrimitive, {
    root: {
      tag: "ui-switch",
      formAssociated: true,
      state: {
        checked: {
          get: (api) => api.getChecked(),
          set: (api, checked) => api.internal.write(!!checked)
        }
      },
      api: toggleApi
    },
    thumb: { tag: "ui-switch-thumb", display: "block" }
  });
}
export {
  defineCheckboxElements,
  defineCheckboxGroupElements,
  defineSwitchElements
};
