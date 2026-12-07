// src/dialog.ts
import { dialog } from "@ui-sdk/core/dialog";
import { alertDialog } from "@ui-sdk/core/alert-dialog";
import { actionOf } from "./action.js";
import { definePart, createParts, wrappedButton } from "./define-element.js";
import {
  closesOnOutsidePress,
  popupApi,
  popupKinds,
  popupPortal,
  popupState,
  renderPopupTitle,
  sheetPortal
} from "./popup.js";
var portalSlots = ["backdrop", "content"];
var ownerOptions = () => ({ container: void 0 });
function defineDialogParts(primitive, owner) {
  definePart(primitive, "trigger", {
    tag: `${owner}-trigger`,
    display: "contents",
    target: wrappedButton
  });
  definePart(primitive, "close", {
    tag: `${owner}-close`,
    display: "contents",
    target: wrappedButton,
    context: (el) => el.hasAttribute("action") ? { action: actionOf(el) } : {}
  });
  definePart(primitive, "shortcut", {
    tag: `${owner}-shortcut`,
    context: (el) => ({
      shortcut: el.closest(`${owner}-trigger`)?.getAttribute("shortcut") ?? void 0
    })
  });
  definePart(primitive, "backdrop", `${owner}-backdrop`);
  definePart(primitive, "content", {
    tag: `${owner}-content`,
    kinds: popupKinds
  });
  definePart(primitive, "title", {
    tag: `${owner}-title`,
    display: "block",
    render: renderPopupTitle
  });
  definePart(primitive, "description", {
    tag: `${owner}-description`,
    display: "block",
    // A paragraph, like the p other frameworks render.
    render(el) {
      if (!el.hasAttribute("as-child") && !el.hasAttribute("role")) {
        el.setAttribute("role", "paragraph");
      }
    }
  });
}
function defineDialogElements() {
  createParts(dialog, {
    root: {
      tag: "ui-dialog",
      display: "contents",
      kinds: popupKinds,
      defaults: {
        modal: true,
        dismissible: true,
        closeOnOutsidePress: closesOnOutsidePress
      },
      // Selectors of elements that stay usable while it's modal, as a property too.
      properties: ["persistentElements"],
      options: ownerOptions,
      state: popupState,
      api: popupApi,
      portal: sheetPortal("ui-dialog-viewport", portalSlots)
    }
  });
  defineDialogParts(dialog, "ui-dialog");
}
function defineAlertDialogElements() {
  createParts(alertDialog, {
    root: {
      tag: "ui-alert-dialog",
      display: "contents",
      kinds: popupKinds,
      defaults: { dismissible: true },
      properties: ["persistentElements"],
      options: ownerOptions,
      state: popupState,
      api: popupApi,
      portal: { ...popupPortal, slots: portalSlots }
    }
  });
  defineDialogParts(alertDialog, "ui-alert-dialog");
}
export {
  defineAlertDialogElements,
  defineDialogElements
};
