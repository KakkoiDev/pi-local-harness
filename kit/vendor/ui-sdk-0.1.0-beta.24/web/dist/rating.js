// src/rating.ts
import { rating } from "@ui-sdk/core/rating";
import { createParts } from "./define-element.js";
import { element, templateOf } from "./list.js";
var owner = "ui-rating";
function defineRatingElements() {
  createParts(rating, {
    root: {
      tag: owner,
      formAssociated: true,
      state: {
        value: {
          get: (api) => api.getValue(),
          set: (api, value) => api.setValue(value)
        }
      },
      api: ["getValue", "setValue", "focus"],
      render(el, { api }) {
        renderStars(el, api);
        const observer = new MutationObserver(() => renderStars(el, api));
        observer.observe(el, { attributeFilter: ["max", "step"] });
        return () => observer.disconnect();
      }
    },
    // A star isn't a choice, its radios are: like core, it's keyed by nothing,
    // so an agent doesn't offer the stars as items.
    item: { tag: "ui-rating-item", context: () => ({ id: "" }) },
    radio: "ui-rating-radio"
  });
}
function renderStars(el, api) {
  const items = [...el.querySelectorAll(":scope > ui-rating-item")];
  const max = api.internal.max();
  for (const item of items.slice(max)) {
    item.remove();
  }
  for (let index = 1; index <= max; index++) {
    let item = items[index - 1];
    if (!item) {
      item = element(
        "ui-rating-item",
        { index: String(index) },
        void 0,
        templateOf(el)
      );
      el.append(item);
    }
    if (item.getAttribute("index") !== String(index)) {
      item.setAttribute("index", String(index));
    }
    renderRadios(item, api.internal.values(index).map(String));
  }
}
function renderRadios(item, values) {
  const radios = [...item.querySelectorAll(":scope > ui-rating-radio")];
  if (radios.map((radio) => radio.getAttribute("value")).join() === values.join()) {
    return;
  }
  for (const radio of radios) {
    radio.remove();
  }
  item.append(...values.map((value) => element("ui-rating-radio", { value })));
}
export {
  defineRatingElements
};
