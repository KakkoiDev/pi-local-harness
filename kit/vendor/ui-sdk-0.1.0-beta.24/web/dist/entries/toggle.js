// src/entries/toggle.ts
import { defineToggleElements, defineToggleGroupElements } from "../toggle.js";
import {
  createToggleController,
  createToggleGroupController
} from "@ui-sdk/core/toggle";
defineToggleElements();
defineToggleGroupElements();
export {
  createToggleController,
  createToggleGroupController
};
