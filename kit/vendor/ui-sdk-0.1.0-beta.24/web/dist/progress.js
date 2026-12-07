// src/progress.ts
import { partState } from "@ui-sdk/core/renderer";
import { progress } from "@ui-sdk/core/progress";
import { showDefaultText } from "./default-text.js";
import { createParts } from "./define-element.js";
var valueText = (_, instance) => partState(instance.part("value")).text;
function defineProgressElements() {
  createParts(progress, {
    root: {
      tag: "ui-progress",
      display: "block",
      render: (el, instance) => showDefaultText(el, instance, "ui-progress-value", valueText)
    },
    track: { tag: "ui-progress-track", display: "block" },
    indicator: { tag: "ui-progress-indicator", display: "block" },
    label: "ui-progress-label",
    value: "ui-progress-value"
  });
}
export {
  defineProgressElements
};
