// src/field.ts
import { field, fieldGroup, fieldSet } from "@ui-sdk/core/field";
import {
  checkFieldOutside,
  fieldOutsideAttrs,
  fieldOutsideErrorShown
} from "@ui-sdk/core/renderer";
import { createParts } from "./define-element.js";
var owner = "ui-field";
var written = /* @__PURE__ */ new WeakMap();
function writeAlone(el, slot) {
  for (const [name, value] of Object.entries(fieldOutsideAttrs(slot))) {
    if (el.getAttribute(name) !== value) {
      el.setAttribute(name, value);
    }
  }
}
function labelAlone(el, host) {
  writeAlone(el, "label");
  if (el === host && host.hasAttribute("as-child")) {
    return;
  }
  checkFieldOutside(
    el,
    "label",
    "Put `as-child` on the <ui-field-label>, around a native <label> that wraps the control."
  );
}
function errorAlone(el, host) {
  if (el === host && host.hasAttribute("as-child")) {
    return;
  }
  writeAlone(el, "error");
  const match = host.getAttribute("match");
  el.hidden = !fieldOutsideErrorShown({
    match: match === "" || match === "true"
  });
}
function defineFieldElements() {
  createParts(field, {
    root: {
      tag: owner,
      display: "block",
      // `invalid` is three-way, so its property writes "false" for false, and
      // reads undefined without the attribute, which leaves it to the browser.
      kinds: { invalid: (value) => value !== "false" },
      // Empty errors show the current message.
      render(el, instance) {
        const update = () => {
          for (const error of Array.from(
            el.querySelectorAll("ui-field-error")
          )) {
            if (error.closest(owner) !== el) {
              continue;
            }
            if (!("message" in error.dataset) && error.childNodes.length) {
              continue;
            }
            if (el.invalid === true && "message" in error.dataset && written.has(error) && error.textContent && error.textContent !== written.get(error)) {
              delete error.dataset.message;
              continue;
            }
            error.dataset.message = "";
            const message = instance.api.internal.message();
            if (error.textContent !== message) {
              error.textContent = message;
            }
            written.set(error, message);
          }
        };
        queueMicrotask(update);
        return instance.subscribe(update);
      }
    },
    // Outside any field, a label is plain. With as-child on a native <label>,
    // it labels the control inside it, like a card around a whole field.
    label: { tag: "ui-field-label", display: "block", alone: labelAlone },
    // Describes the nearest field, or the whole field set when no field is closer.
    description: {
      tag: "ui-field-description",
      owners: ["ui-field-set"],
      display: "block",
      alone: (el) => writeAlone(el, "description")
    },
    error: { tag: "ui-field-error", display: "block", alone: errorAlone }
  });
  createParts(fieldSet, {
    // Wraps a native <fieldset> and its <legend>, so `disabled` disables every
    // control inside it the way the browser does.
    root: {
      tag: "ui-field-set",
      display: "contents",
      children: {
        set: (el) => el.querySelector(":scope > fieldset"),
        legend: (el) => el.querySelector(":scope > fieldset > legend")
      },
      optionalChildren: ["legend"]
    },
    legend: { tag: "ui-field-legend", display: "block" }
  });
  createParts(fieldGroup, {
    root: { tag: "ui-field-group", self: "group", display: "block" }
  });
}
export {
  defineFieldElements
};
