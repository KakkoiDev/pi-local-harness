// src/label.ts
import { label } from "@ui-sdk/core/label";
import { createParts } from "./define-element.js";
function defineLabelElements() {
  createParts(label, {
    root: { tag: "ui-label" }
  });
}
export {
  defineLabelElements
};
