// src/otp-input.ts
import { otpInput } from "@ui-sdk/core/otp-input";
import { showDefaultText } from "./default-text.js";
import { createParts } from "./define-element.js";
import { forwardAttributes } from "./forward-attributes.js";
import { partState } from "@ui-sdk/core/renderer";
var owner = "ui-otp-input";
function slotIndex(el) {
  const explicit = el.getAttribute("index");
  if (explicit !== null) {
    return { index: Number(explicit), id: explicit };
  }
  const root = el.closest(owner);
  const slots = root ? Array.from(root.querySelectorAll("ui-otp-input-slot")) : [el];
  const index = Math.max(0, slots.indexOf(el));
  return { index, id: String(index) };
}
var inputAttributes = [
  "aria-label",
  "aria-labelledby",
  "aria-describedby",
  "aria-invalid",
  "aria-busy",
  "aria-required",
  "aria-errormessage",
  "aria-details",
  "autofocus"
];
var withInput = /* @__PURE__ */ new WeakSet();
function defineOTPInputElements() {
  createParts(otpInput, {
    root: {
      tag: owner,
      display: "block",
      state: {
        value: {
          get: (api) => api.getValue(),
          set: (api, value) => api.setValue(value ?? "")
        }
      },
      api: ["getValue", "setValue", "clear", "focus"],
      render(el, instance) {
        if (!withInput.has(el)) {
          withInput.add(el);
          const written = el.querySelector(
            ":scope > ui-otp-input-control input"
          );
          const input = written ?? document.createElement("input");
          forwardAttributes(el, input, inputAttributes);
          if (!written) {
            const wrapper = document.createElement("ui-otp-input-control");
            wrapper.append(input);
            el.append(wrapper);
          }
        }
        return showDefaultText(el, instance, "ui-otp-input-slot", (slot) => {
          const { char } = partState(
            instance.part("slot", slotIndex(slot))
          );
          return char ?? "";
        });
      }
    },
    control: {
      tag: "ui-otp-input-control",
      display: "contents",
      target: (el) => el.querySelector("input")
    },
    group: { tag: "ui-otp-input-group", display: "block" },
    slot: { tag: "ui-otp-input-slot", display: "block", context: slotIndex },
    separator: { tag: "ui-otp-input-separator", display: "block" }
  });
}
export {
  defineOTPInputElements
};
