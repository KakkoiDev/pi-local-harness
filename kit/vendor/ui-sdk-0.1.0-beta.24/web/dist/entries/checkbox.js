// src/entries/checkbox.ts
import {
  defineCheckboxElements,
  defineCheckboxGroupElements
} from "../checkbox.js";
import {
  createCheckboxController,
  createCheckboxGroupController
} from "@ui-sdk/core/checkbox";
defineCheckboxElements();
defineCheckboxGroupElements();
export {
  createCheckboxController,
  createCheckboxGroupController
};
