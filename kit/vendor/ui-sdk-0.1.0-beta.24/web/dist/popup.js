// src/popup.ts
import { attrs, portalTarget, present } from "@ui-sdk/core/renderer";
import {
  findContainer,
  inheritedPortal,
  instanceOf,
  passPortalOn
} from "./define-element.js";
var popupPortal = {
  slots: ["content"],
  container: (el, part) => {
    const own = part?.slot === "content" ? part.el?.getAttribute("container") ?? null : null;
    const selector = own ?? el.getAttribute("container");
    return selector ? findContainer(el, selector) : inheritedPortal(el);
  }
};
var viewports = /* @__PURE__ */ new WeakMap();
function sheetPortal(viewportTag, slots = popupPortal.slots) {
  return {
    slots,
    container(el, part) {
      const target = popupPortal.container(el, part);
      const instance = instanceOf(el);
      if (!instance || attrs(instance.part(part.slot, part.props))["data-presentation"] !== "sheet") {
        return target;
      }
      let viewport = viewports.get(el);
      if (!viewport) {
        const created = el.ownerDocument.createElement(viewportTag);
        created.setAttribute(
          "data-slot",
          attrs(instance.part("viewport", {}))["data-slot"] ?? ""
        );
        new MutationObserver(
          () => created.hasChildNodes() || created.remove()
        ).observe(created, {
          childList: true
        });
        viewports.set(el, created);
        viewport = created;
      }
      const container = portalTarget(target);
      const parent = container ?? el;
      if (viewport.parentNode !== parent) {
        parent.append(viewport);
      }
      passPortalOn(viewport, container);
      return viewport;
    }
  };
}
var headers = /* @__PURE__ */ new WeakMap();
function sheetInputPortal(viewportTag) {
  const sheet = sheetPortal(viewportTag);
  return {
    slots: [...sheet.slots, "input"],
    container(el, part) {
      if (part.slot !== "input") {
        return sheet.container(el, part);
      }
      const instance = instanceOf(el);
      const header = headers.get(el);
      const parent = part.el?.parentElement ?? null;
      const content = instance && present(instance.part("header", {})) && instance.api.internal.contentElement?.();
      if (!instance || !content) {
        header?.remove();
        return parent === header ? null : parent;
      }
      const target = header ?? el.ownerDocument.createElement("div");
      if (!header) {
        target.setAttribute(
          "data-slot",
          attrs(instance.part("header", {}))["data-slot"] ?? ""
        );
        headers.set(el, target);
      }
      if (target.parentElement !== content) {
        content.prepend(target);
      }
      return target;
    }
  };
}
var popupKinds = { container: "string" };
var popupApi = ["isOpen", "setOpen", "open", "close", "toggle", "getPayload", "focus"];
var popupState = {
  open: {
    get: (api) => api.isOpen(),
    set: (api, open) => api.setOpen(!!open)
  }
};
var closesOnOutsidePress = (el) => el.getAttribute("modal") !== "false";
function renderPopupTitle(el) {
  if (el.hasAttribute("as-child") || el.hasAttribute("role")) {
    return;
  }
  if (el.querySelector("h1, h2, h3, h4, h5, h6, [role=heading]")) {
    return;
  }
  el.setAttribute("role", "heading");
  el.setAttribute("aria-level", "2");
}
export {
  closesOnOutsidePress,
  popupApi,
  popupKinds,
  popupPortal,
  popupState,
  renderPopupTitle,
  sheetInputPortal,
  sheetPortal
};
