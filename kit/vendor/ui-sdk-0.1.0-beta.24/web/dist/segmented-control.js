// src/segmented-control.ts
import {
  segmentedControl
} from "@ui-sdk/core/segmented-control";
import { createParts } from "./define-element.js";
function defineSegmentedControlElements() {
  createParts(segmentedControl, {
    root: {
      tag: "ui-segmented-control",
      defaults: { loop: true },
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
    item: { tag: "ui-segmented-control-item", formAssociated: true },
    indicator: "ui-segmented-control-indicator"
  });
}
export {
  defineSegmentedControlElements
};
