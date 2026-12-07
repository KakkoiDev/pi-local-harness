// src/slider.ts
import { attrs, partState } from "@ui-sdk/core/renderer";
import { slider } from "@ui-sdk/core/slider";
import { showDefaultText } from "./default-text.js";
import { createParts } from "./define-element.js";
import { forwardAttributes } from "./forward-attributes.js";
var owner = "ui-slider";
function thumbIndex(el) {
  const own = el.closest("ui-slider-thumb");
  if (!own) {
    return {};
  }
  const explicit = own.getAttribute("index");
  const root = own.closest(owner);
  const thumbs = root ? Array.from(root.querySelectorAll("ui-slider-thumb")) : [own];
  const index = explicit === null ? Math.max(0, thumbs.indexOf(own)) : Number(explicit);
  return { index, id: String(index) };
}
var inputAttributes = ["aria-label", "aria-labelledby", "aria-describedby"];
function defineSliderElements() {
  createParts(slider, {
    root: {
      tag: owner,
      display: "block",
      formAssociated: true,
      // The framework adapters pass it, never an attribute or a property.
      kinds: { thumbInputId: null },
      state: {
        value: {
          get: (api) => api.getValue(),
          set: (api, value) => api.setValue(value)
        }
      },
      api: ["getValue", "setValue", "focus"],
      // Empty values show the formatted value, and inside a thumb, that thumb's.
      render(el, instance) {
        return showDefaultText(el, instance, "ui-slider-value", (value) => {
          if (!value.closest("ui-slider-thumb")) {
            return partState(instance.part("value", {})).text;
          }
          return String(
            attrs(instance.part("thumb-input", thumbIndex(value)))["aria-valuetext"]
          );
        });
      }
    },
    control: { tag: "ui-slider-control", display: "block" },
    track: { tag: "ui-slider-track", display: "block" },
    indicator: { tag: "ui-slider-indicator", display: "block" },
    thumb: {
      tag: "ui-slider-thumb",
      display: "block",
      context: thumbIndex,
      // Adds the range input that takes focus, named by the thumb's own label.
      render(el) {
        if (el.querySelector(":scope > ui-slider-thumb-input")) {
          return;
        }
        const wrapper = document.createElement("ui-slider-thumb-input");
        const input = document.createElement("input");
        forwardAttributes(el, input, inputAttributes);
        wrapper.append(input);
        el.append(wrapper);
      }
    },
    "thumb-input": {
      tag: "ui-slider-thumb-input",
      display: "contents",
      context: thumbIndex,
      target: (el) => el.querySelector("input")
    },
    value: { tag: "ui-slider-value", display: "block" }
  });
}
export {
  defineSliderElements
};
