// src/number-input.ts
import { numberInput } from "@ui-sdk/core/number-input";
import { createParts } from "./define-element.js";
var owner = "ui-number-input";
var authoredDisabled = /* @__PURE__ */ new WeakMap();
function stepButtonProps(el) {
  const inner = el.querySelector("button");
  if (!inner) {
    return {};
  }
  if (!authoredDisabled.has(inner)) {
    authoredDisabled.set(inner, inner.hasAttribute("disabled"));
  }
  return authoredDisabled.get(inner) ? { disabled: true } : {};
}
function defineNumberInputElements() {
  createParts(numberInput, {
    root: {
      tag: owner,
      display: "block",
      formAssociated: true,
      // The framework adapters pass it, never an attribute or a property.
      kinds: { controlId: null },
      // A disabled <ui-field> around it disables it, as a disabled Field does
      // in the other frameworks.
      options: (el) => ({
        ...el.closest("ui-field")?.hasAttribute("disabled") && {
          disabled: true
        }
      }),
      state: {
        value: {
          get: (api) => api.getValue(),
          set: (api, value) => api.setValue(value)
        }
      },
      api: ["getValue", "setValue", "increment", "decrement", "focus"],
      // The scrub cursor is fixed to the viewport, so it moves to the body while
      // shown, where transformed ancestors can't offset it.
      portal: { slots: ["scrub-area-cursor"], container: () => document.body }
    },
    group: { tag: "ui-number-input-group", display: "block" },
    // These wrap your own <input> and <button>s, so they keep their native
    // behavior. `disabled` on a step button's element or on its <button> disables it.
    control: {
      tag: "ui-number-input-control",
      display: "contents",
      target: (el) => el.querySelector("input")
    },
    increment: {
      tag: "ui-number-input-increment",
      display: "contents",
      target: (el) => el.querySelector("button"),
      context: stepButtonProps
    },
    decrement: {
      tag: "ui-number-input-decrement",
      display: "contents",
      target: (el) => el.querySelector("button"),
      context: stepButtonProps
    },
    // Any number of scrub areas, anywhere inside, or anywhere on the page with
    // `for="<number input id>"`, like an icon in a toolbar.
    "scrub-area": "ui-number-input-scrub-area",
    "scrub-area-cursor": {
      tag: "ui-number-input-scrub-area-cursor",
      display: "block"
    }
  });
}
export {
  defineNumberInputElements
};
