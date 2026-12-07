// src/toolbar.ts
import { toolbar } from "@ui-sdk/core/toolbar";
import { createParts } from "./define-element.js";
var wrappedControl = (el) => el.querySelector("button, a[href], input, textarea") ?? el.firstElementChild;
function defineToolbarElements() {
  createParts(toolbar, {
    root: {
      tag: "ui-toolbar",
      display: "block",
      defaults: { loop: true },
      api: ["focus"]
    },
    button: {
      tag: "ui-toolbar-button",
      display: "contents",
      target: wrappedControl,
      defaults: { focusableWhenDisabled: true }
    },
    input: {
      tag: "ui-toolbar-input",
      display: "contents",
      target: wrappedControl,
      defaults: { focusableWhenDisabled: true }
    },
    link: {
      tag: "ui-toolbar-link",
      display: "contents",
      target: wrappedControl
    },
    group: { tag: "ui-toolbar-group", display: "block" },
    separator: { tag: "ui-toolbar-separator", display: "block" }
  });
}
export {
  defineToolbarElements
};
