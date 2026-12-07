// src/input.ts
import {
  input,
  inputGroup,
  textarea
} from "@ui-sdk/core/input";
import { createParts, wrappedChild } from "./define-element.js";
var textApi = [
  "getValue",
  "setValue",
  "clear",
  "focus"
];
var textState = {
  value: {
    get: (api) => api.getValue(),
    set: (api, value) => api.setValue(value ?? "")
  }
};
var controlProps = {
  attributes: ["disabled", "readonly", "required"],
  read: (el) => {
    const field = el;
    return {
      disabled: field.disabled,
      readOnly: field.readOnly,
      required: field.required
    };
  }
};
function defineInputElements() {
  createParts(input, {
    root: {
      tag: "ui-input",
      display: "contents",
      children: { root: (el) => el.querySelector(":scope > input") },
      childProps: controlProps,
      state: textState,
      api: textApi
    }
  });
  createParts(textarea, {
    root: {
      tag: "ui-textarea",
      display: "contents",
      children: { root: (el) => el.querySelector(":scope > textarea") },
      childProps: controlProps,
      // The submit shortcut submits the form the textarea is in, so a form's own
      // submit event hears it. A bubbling "submit" event would reach the form too.
      silent: ["onSubmit"],
      state: textState,
      api: textApi
    }
  });
}
function defineInputGroupElements() {
  createParts(inputGroup, {
    root: { tag: "ui-input-group", self: "group", display: "block" },
    clear: {
      tag: "ui-input-clear",
      display: "contents",
      target: wrappedChild("button")
    }
  });
}
export {
  defineInputElements,
  defineInputGroupElements
};
