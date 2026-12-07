// src/overlays.ts
import { toasterInternals } from "@ui-sdk/core/renderer";
import {
  overlays as sharedOverlays
} from "@ui-sdk/core/overlays";
import { claimTag, whenGone } from "./define-element.js";
import { defineAlertDialogElements } from "./dialog.js";
import { defineToastElements } from "./toast.js";
import { createOverlays, overlays } from "@ui-sdk/core/overlays";
function element(tag, text) {
  const el = document.createElement(tag);
  if (text) {
    el.textContent = text;
  }
  return el;
}
function toasterRegion(host, toaster) {
  const region = element("ui-toast-region");
  region.hosted = true;
  region.toaster = toaster;
  for (const [name, value] of Object.entries(host.toast?.attributes ?? {})) {
    region.setAttribute(name, value);
  }
  if (host.toast?.template) {
    region.append(host.toast.template.cloneNode(true));
  }
  const show = () => {
    const placed = toasterInternals(toaster).hasPlacedRegion();
    if (placed && region.isConnected) {
      region.remove();
    }
    if (!placed && !region.isConnected) {
      host.append(region);
    }
  };
  const stop = toaster.subscribe(show);
  show();
  return () => {
    stop();
    region.remove();
  };
}
function confirmDialog(host, entry) {
  const question = entry.payload ?? {};
  const dialog = element("ui-alert-dialog");
  dialog.controller = entry.controller;
  const content = element("ui-alert-dialog-content");
  content.append(element("ui-alert-dialog-title", question.title));
  if (question.description) {
    content.append(element("ui-alert-dialog-description", question.description));
  }
  const actions = element("div");
  const cancel = element("ui-alert-dialog-close");
  cancel.append(element("button", question.cancelLabel ?? "Cancel"));
  const agree = element("ui-alert-dialog-close");
  agree.setAttribute("value", "confirm");
  agree.append(element("button", question.confirmLabel ?? "Continue"));
  actions.append(cancel, agree);
  content.append(actions);
  dialog.append(content);
  dialog.addEventListener("openchangecomplete", (event) => {
    if (event.detail.value === false) {
      entry.done();
    }
  });
  host.append(dialog);
  let opening = true;
  const frame = requestAnimationFrame(() => {
    opening = false;
    entry.open();
  });
  return () => {
    dialog.remove();
    if (!opening) {
      return;
    }
    cancelAnimationFrame(frame);
    entry.done();
  };
}
function defineOverlayHostElements() {
  defineToastElements();
  defineAlertDialogElements();
  if (!claimTag("ui-overlay-host")) {
    return;
  }
  customElements.define(
    "ui-overlay-host",
    class extends HTMLElement {
      #rendered = /* @__PURE__ */ new Map();
      #stop;
      #attached;
      connectedCallback() {
        const host = this;
        const overlays2 = host.overlays ?? sharedOverlays;
        if (this.#stop && overlays2 === this.#attached) {
          return;
        }
        this.#teardown();
        this.#attached = overlays2;
        const release = overlays2.attachHost();
        const sync = () => {
          const entries = overlays2.entries();
          for (const [entry, remove] of this.#rendered) {
            if (!entries.includes(entry)) {
              remove();
              this.#rendered.delete(entry);
            }
          }
          for (const entry of entries) {
            if (this.#rendered.has(entry)) {
              continue;
            }
            if (entry.type === "toaster") {
              this.#rendered.set(
                entry,
                toasterRegion(
                  host,
                  entry.data.toaster
                )
              );
            }
            if (entry.type === "confirm") {
              this.#rendered.set(
                entry,
                confirmDialog(host, entry.data)
              );
            }
          }
        };
        const unsubscribe = overlays2.subscribe(sync);
        sync();
        this.#stop = () => {
          unsubscribe();
          release();
        };
      }
      disconnectedCallback() {
        whenGone(this, () => this.#teardown());
      }
      #teardown() {
        this.#stop?.();
        this.#stop = void 0;
        for (const remove of this.#rendered.values()) {
          remove();
        }
        this.#rendered.clear();
      }
    }
  );
}
export {
  createOverlays,
  defineOverlayHostElements,
  overlays
};
