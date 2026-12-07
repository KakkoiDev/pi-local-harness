// src/color-picker.ts
import { colorPicker } from "@ui-sdk/core/color-picker";
import { createParts, ownButton } from "./define-element.js";
function own(tag) {
  return (el) => {
    const written = el.querySelector(tag);
    if (written) {
      return written;
    }
    const made = el.ownerDocument.createElement(tag);
    el.append(made);
    return made;
  };
}
function defineColorPickerElements() {
  createParts(colorPicker, {
    root: {
      tag: "ui-color-picker",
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
    area: { tag: "ui-color-picker-area", display: "block" },
    "area-thumb": { tag: "ui-color-picker-area-thumb", display: "block" },
    "area-canvas": {
      tag: "ui-color-picker-area-canvas",
      display: "contents",
      target: own("canvas")
    },
    slider: { tag: "ui-color-picker-slider", display: "block" },
    "slider-thumb": { tag: "ui-color-picker-slider-thumb", display: "block" },
    input: {
      tag: "ui-color-picker-input",
      display: "contents",
      target: own("input")
    },
    "channel-input": {
      tag: "ui-color-picker-channel-input",
      display: "contents",
      target: own("input")
    },
    swatch: { tag: "ui-color-picker-swatch", display: "block" },
    "eye-dropper": {
      tag: "ui-color-picker-eye-dropper",
      display: "contents",
      target: ownButton()
    },
    swatches: { tag: "ui-color-picker-swatches", display: "block" },
    "swatch-item": {
      tag: "ui-color-picker-swatch-item",
      display: "contents",
      target: ownButton()
    }
  });
}
export {
  defineColorPickerElements
};
