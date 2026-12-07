// src/radio.ts
import { radioGroup } from "@ui-sdk/core/radio";
import { createParts } from "./define-element.js";
var owner = "ui-radio-group";
function defineRadioGroupElements() {
  createParts(radioGroup, {
    root: {
      tag: owner,
      defaults: { loop: true },
      self: "group",
      display: "block",
      formAssociated: true,
      state: {
        value: {
          get: (api) => api.getValue(),
          set: (api, value) => api.setValue(value)
        }
      },
      api: ["getValue", "setValue", "focus"]
    },
    // Form-associated, so a <label> around or pointing at an item checks it.
    radio: {
      tag: "ui-radio",
      // Each radio fills the root slot, since the element that owns the group fills `group`.
      slot: "root",
      formAssociated: true
    },
    indicator: "ui-radio-indicator"
  });
}
export {
  defineRadioGroupElements
};
