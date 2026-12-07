// src/carousel.ts
import { carousel } from "@ui-sdk/core/carousel";
import { createParts, wrappedButton } from "./define-element.js";
var wrapper = { display: "contents", target: wrappedButton };
function defineCarouselElements() {
  createParts(carousel, {
    root: {
      tag: "ui-carousel",
      display: "block",
      defaults: { drag: true },
      // `page` and `playing` are live: setting the property or the attribute
      // pages or rotates, like a controller, and fires the change event.
      state: {
        page: {
          get: (api) => api.getPage(),
          set: (api, page) => api.setPage(Number(page))
        },
        playing: {
          get: (api) => api.isPlaying(),
          set: (api, playing) => api.setPlaying(!!playing)
        }
      },
      api: [
        "getPage",
        "getPageCount",
        "setPage",
        "next",
        "previous",
        "canNext",
        "canPrevious",
        "getProgress",
        "isPlaying",
        "setPlaying",
        "play",
        "pause"
      ]
    },
    viewport: { tag: "ui-carousel-viewport", display: "block" },
    content: { tag: "ui-carousel-content", display: "block" },
    item: { tag: "ui-carousel-item", display: "block" },
    previous: { tag: "ui-carousel-previous", ...wrapper },
    next: { tag: "ui-carousel-next", ...wrapper },
    "play-toggle": { tag: "ui-carousel-play-toggle", ...wrapper },
    "indicator-group": { tag: "ui-carousel-indicator-group", display: "block" },
    indicator: {
      tag: "ui-carousel-indicator",
      ...wrapper,
      render: (el) => el.setAttribute("role", "none")
    }
  });
}
export {
  defineCarouselElements
};
