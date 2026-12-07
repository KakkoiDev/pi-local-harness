// src/token-input.ts
import {
  tokenInput
} from "@ui-sdk/core/token-input";
import { createParts, reconfigureInside } from "./define-element.js";
var owner = "ui-token-input";
function tokenOf(el) {
  const id = el.closest("[data-token-id]")?.getAttribute("data-token-id") ?? "";
  return { id, token: id };
}
function defineTokenInputElements() {
  createParts(tokenInput, {
    root: {
      tag: owner,
      formAssociated: true,
      properties: ["renderToken"],
      // The submit shortcut submits the form the element is in, so a form's own
      // submit event hears it. A bubbling "submit" event would reach the form too.
      silent: ["onSubmit"],
      // A disabled <ui-field> around it disables it, as a disabled Field does
      // in the other frameworks.
      options: (el) => ({
        ...el.closest("ui-field")?.hasAttribute("disabled") && {
          disabled: true
        }
      }),
      display: "block",
      state: {
        value: {
          get: (api) => api.getValue(),
          set: (api, value) => api.setValue(
            typeof value === "string" ? api.internal.codec().parse(value) : value
          )
        }
      },
      api: [
        "getValue",
        "setValue",
        "getText",
        "getLabel",
        "insert",
        "updateToken",
        "removeToken",
        "undo",
        "redo",
        "canUndo",
        "canRedo",
        "clear",
        "focus"
      ],
      render(el, { api, subscribe }) {
        const target = el;
        const mode = contentMode(target);
        api.internal.setCustom(mode !== "label");
        reconfigureInside(el);
        const rendered = /* @__PURE__ */ new WeakMap();
        const showTokens = () => renderTokens(target, api, rendered);
        showTokens();
        const unsubscribe = subscribe(showTokens);
        return () => {
          unsubscribe();
          if (el.isConnected && contentMode(target) === mode) {
            return;
          }
          for (const { host } of api.internal.hosts()) {
            if (rendered.has(host)) {
              host.replaceChildren();
            }
          }
        };
      }
    },
    editor: { tag: "ui-token-input-editor", display: "block" },
    token: { tag: "ui-token-input-token", context: tokenOf },
    "token-remove": { tag: "ui-token-input-token-remove", context: tokenOf }
  });
}
var contentMode = (el) => el.renderToken ? "renderToken" : el.querySelector(":scope > template") ? "template" : "label";
function renderTokens(el, api, rendered) {
  const template = el.querySelector(":scope > template");
  for (const { token, host } of api.internal.hosts()) {
    if (rendered.get(host) === token) {
      continue;
    }
    rendered.set(host, token);
    if (el.renderToken) {
      el.renderToken(token, host);
      continue;
    }
    if (!template) {
      continue;
    }
    if (!host.firstChild) {
      host.append(template.content.cloneNode(true));
    }
    for (const label of host.querySelectorAll("[data-token-label]")) {
      label.textContent = token.label;
    }
  }
}
export {
  defineTokenInputElements
};
