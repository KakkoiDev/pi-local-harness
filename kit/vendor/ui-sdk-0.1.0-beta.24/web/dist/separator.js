// src/separator.ts
import { separator } from "@ui-sdk/core/separator";
import { createParts } from "./define-element.js";
function defineSeparatorElements() {
  createParts(separator, {
    root: { tag: "ui-separator", display: "block" }
  });
}
export {
  defineSeparatorElements
};
