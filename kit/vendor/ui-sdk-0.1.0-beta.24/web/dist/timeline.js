// src/timeline.ts
import { timeline } from "@ui-sdk/core/timeline";
import { createParts } from "./define-element.js";
function defineTimelineElements() {
  createParts(timeline, {
    root: {
      tag: "ui-timeline",
      display: "block",
      defaults: { loop: true },
      api: ["focus"]
    },
    item: { tag: "ui-timeline-item", display: "block" },
    marker: { tag: "ui-timeline-marker", display: "block" },
    connector: { tag: "ui-timeline-connector", display: "block" },
    // Binds to the `<time>` inside it, so its `datetime` stays machine readable.
    time: {
      tag: "ui-timeline-time",
      display: "block",
      target: (el) => el.querySelector(":scope > time") ?? el
    },
    title: { tag: "ui-timeline-title", display: "block" },
    description: { tag: "ui-timeline-description", display: "block" }
  });
}
export {
  defineTimelineElements
};
