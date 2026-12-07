// src/scroll-area.ts
import { scrollArea } from "@ui-sdk/core/scroll-area";
import { createParts, wrappedButton } from "./define-element.js";
var owner = "ui-scroll-area";
var thumbAxis = (el) => {
  const orientation = el.closest("ui-scroll-area-scrollbar")?.getAttribute("orientation") ?? "vertical";
  return { id: orientation, orientation };
};
function defineScrollAreaElements() {
  createParts(scrollArea, {
    root: {
      tag: owner,
      display: "block",
      api: [
        "scrollToEnd",
        "scrollToStart",
        "isAtEnd",
        "isAtStart",
        "isSticking"
      ]
    },
    viewport: { tag: "ui-scroll-area-viewport", display: "block" },
    content: { tag: "ui-scroll-area-content", display: "block" },
    scrollbar: {
      tag: "ui-scroll-area-scrollbar",
      display: "block",
      context: (el) => ({ id: el.getAttribute("orientation") ?? "vertical" })
    },
    thumb: {
      tag: "ui-scroll-area-thumb",
      display: "block",
      context: thumbAxis
    },
    corner: { tag: "ui-scroll-area-corner", display: "block" },
    // A wrapper, so the button stays a real button with its built-in behavior.
    "scroll-to-end": {
      tag: "ui-scroll-area-scroll-to-end",
      display: "contents",
      target: wrappedButton
    }
  });
}
export {
  defineScrollAreaElements
};
