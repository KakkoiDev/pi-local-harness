// src/button.ts
import { button } from "@ui-sdk/core/button";
import { actionOf } from "./action.js";
import { createParts, wrappedButton } from "./define-element.js";
var authoredTypes = /* @__PURE__ */ new WeakMap();
var isButtonType = (type) => type === "button" || type === "submit" || type === "reset";
function authoredType(el) {
  const inner = wrappedButton(el);
  if (!inner) {
    return void 0;
  }
  const current = inner.getAttribute("type");
  const authored = authoredTypes.get(inner);
  const written = isButtonType(authored) ? authored : "button";
  if (!authoredTypes.has(inner) || current !== written) {
    authoredTypes.set(inner, current);
  }
  const type = authoredTypes.get(inner);
  return isButtonType(type) ? type : void 0;
}
function defineButtonElements() {
  createParts(button, {
    root: {
      tag: "ui-button",
      target: wrappedButton,
      display: "contents",
      // The button's own type, as written, so <button type="submit"> stays a submit button.
      kinds: { type: null },
      options: (el) => ({ type: authoredType(el), action: actionOf(el) })
    }
  });
}
export {
  defineButtonElements
};
