// src/menubar.ts
import { menubar } from "@ui-sdk/core/menubar";
import { createParts, instanceOf } from "./define-element.js";
function defineMenubarElements() {
  createParts(menubar, {
    root: {
      tag: "ui-menubar",
      display: "block",
      defaults: { loop: true },
      api: ["focus", "isOpen", "close"],
      // Menus that upgraded first, like when the menubar loads later, bound as
      // menus of their own. They join it now.
      render(el, { api }) {
        for (const menu of el.querySelectorAll("ui-menu")) {
          if (instanceOf(menu) && menubarOf(menu) === api) {
            menu.rebind?.();
          }
        }
      }
    }
  });
}
function menubarOf(el) {
  const found = el.parentElement?.closest("ui-menubar, ui-menu");
  return found?.localName === "ui-menubar" ? instanceOf(found)?.api : void 0;
}
export {
  defineMenubarElements,
  menubarOf
};
