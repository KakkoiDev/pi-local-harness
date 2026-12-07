// src/date-input.ts
import {
  dateInput
} from "@ui-sdk/core/date-input";
import { partState } from "@ui-sdk/core/renderer";
import { timeInput } from "@ui-sdk/core/time-input";
import { createParts } from "./define-element.js";
import { copy } from "./list.js";
var rendered = /* @__PURE__ */ new WeakMap();
function renderSegments(el, instance, tag) {
  const { segments } = partState(instance.part("root", {}));
  const signature = segments.map(
    (segment) => segment.editable ? segment.key : `${segment.key}:${segment.text}`
  ).join("|");
  if (rendered.get(el) === signature) {
    return;
  }
  rendered.set(el, signature);
  const template = el.querySelector(":scope > template");
  for (const child of Array.from(
    el.querySelectorAll(`:scope > ${tag}-segment`)
  )) {
    child.remove();
  }
  for (const segment of segments) {
    const part = copy(template, `${tag}-segment`);
    part.setAttribute("segment", segment.key);
    if (!segment.editable) {
      part.textContent = segment.text;
    } else if (!part.querySelector("input")) {
      part.append(document.createElement("input"));
    }
    el.append(part);
  }
}
function defineSegmented(primitive, tag, dates) {
  createParts(primitive, {
    root: {
      tag,
      display: "block",
      formAssociated: true,
      // `unavailable` as a property takes any matcher, like `{ weekday: [0, 6] }`.
      properties: dates ? ["unavailable"] : [],
      state: {
        value: {
          get: (api) => api.getValue(),
          set: (api, value) => {
            const next = value || null;
            if (next !== api.getValue()) {
              api.setValue(next);
            }
          }
        }
      },
      api: ["getValue", "setValue", "clear", "focus"],
      render(el, instance) {
        const update = () => renderSegments(el, instance, tag);
        update();
        return instance.subscribe(update);
      }
    },
    segment: {
      tag: `${tag}-segment`,
      // A segment you type in binds its <input>; the text between segments is the element itself.
      target: (el) => el.querySelector("input") ?? el,
      context: (el) => {
        const key = el.getAttribute("segment") ?? "";
        return { segment: { key }, id: key };
      },
      rebind: ["segment"]
    }
  });
}
function defineDateInputElements() {
  defineSegmented(dateInput, "ui-date-input", true);
}
function defineTimeInputElements() {
  defineSegmented(
    timeInput,
    "ui-time-input",
    false
  );
}
export {
  defineDateInputElements,
  defineTimeInputElements
};
