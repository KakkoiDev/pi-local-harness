// src/meter.ts
import { partState } from "@ui-sdk/core/renderer";
import { meter } from "@ui-sdk/core/meter";
import { showDefaultText } from "./default-text.js";
import { createParts } from "./define-element.js";
var valueText = (_, instance) => partState(instance.part("value")).text;
function defineMeterElements() {
  createParts(meter, {
    root: {
      tag: "ui-meter",
      display: "block",
      render: (el, instance) => showDefaultText(el, instance, "ui-meter-value", valueText)
    },
    track: { tag: "ui-meter-track", display: "block" },
    indicator: { tag: "ui-meter-indicator", display: "block" },
    label: "ui-meter-label",
    value: "ui-meter-value"
  });
}
export {
  defineMeterElements
};
