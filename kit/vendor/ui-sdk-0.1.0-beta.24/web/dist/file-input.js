// src/file-input.ts
import {
  fileInput,
  formatFileSize,
  relativePath
} from "@ui-sdk/core/file-input";
import { fileKey } from "@ui-sdk/core/renderer";
import { createParts } from "./define-element.js";
import { element } from "./list.js";
var owner = "ui-file-input";
function defineFileInputElements() {
  createParts(fileInput, {
    root: {
      tag: owner,
      display: "block",
      formAssociated: true,
      // `value` is live, and `defaultValue` is the files a form reset returns to.
      state: {
        value: {
          get: (api) => api.getValue(),
          set: (api, files) => api.setValue(files ?? [])
        }
      },
      api: [
        "getValue",
        "setValue",
        "addFiles",
        "removeFile",
        "clear",
        "open",
        "focus",
        "isDragging"
      ],
      // The picker's input is generated inside, once.
      children: {
        input: (el) => {
          const existing = el.querySelector(
            ':scope > input[type="file"]'
          );
          if (existing) {
            return existing;
          }
          const input = el.ownerDocument.createElement("input");
          input.type = "file";
          el.append(input);
          return input;
        }
      },
      // Lists follow the value.
      render(el, { api, subscribe }) {
        renderLists(el, api);
        return subscribe(() => renderLists(el, api));
      }
    },
    // Wraps your own <button>, so it keeps its native behavior.
    trigger: {
      tag: "ui-file-input-trigger",
      display: "contents",
      target: (el) => el.querySelector("button") ?? el.firstElementChild
    },
    // `paste-target` is "document" or a CSS selector. The property also takes
    // an element or a function that returns one.
    dropzone: {
      tag: "ui-file-input-dropzone",
      display: "block",
      properties: ["pasteTarget"]
    },
    list: { tag: "ui-file-input-list", display: "block" },
    item: {
      tag: "ui-file-input-item",
      display: "block",
      // Its value is its file's key.
      kinds: { value: null },
      context: (el) => {
        const file = el.file;
        return file ? { value: fileKey(file) } : {};
      }
    },
    "item-remove": {
      tag: "ui-file-input-item-remove",
      display: "contents",
      target: (el) => el.querySelector("button") ?? el.firstElementChild
    }
  });
}
var renderedValue = /* @__PURE__ */ new WeakMap();
var fileFields = {
  name: (file) => file.name,
  size: (file) => formatFileSize(file.size),
  type: (file) => file.type,
  path: (file) => relativePath(file)
};
function createItem(list, file) {
  const template = list.querySelector(":scope > template");
  const copy = template?.content.firstElementChild?.cloneNode(true);
  const item = copy?.localName === "ui-file-input-item" ? copy : element("ui-file-input-item");
  if (item !== copy) {
    item.append(element("span", { "data-file": "name" }));
    const remove = element("ui-file-input-item-remove");
    remove.append(element("button", { type: "button" }, "\xD7"));
    item.append(remove);
  }
  item.file = file;
  for (const field of item.querySelectorAll("[data-file]")) {
    field.textContent = fileFields[field.dataset.file ?? ""]?.(file) ?? "";
  }
  return item;
}
function renderLists(el, api) {
  const value = api.getValue();
  for (const list of el.querySelectorAll("ui-file-input-list")) {
    if (list.closest(owner) !== el || renderedValue.get(list) === value) {
      continue;
    }
    renderedValue.set(list, value);
    const existing = /* @__PURE__ */ new Map();
    for (const item of list.querySelectorAll(
      ":scope > ui-file-input-item"
    )) {
      if (item.file) {
        existing.set(item.file, item);
      }
    }
    for (const [file, item] of existing) {
      if (!value.includes(file)) {
        item.remove();
      }
    }
    let previous = list.querySelector(":scope > template");
    for (const file of value) {
      const item = existing.get(file) ?? createItem(list, file);
      if (item.parentElement !== list || item.previousElementSibling !== previous) {
        if (previous) {
          previous.after(item);
        } else {
          list.prepend(item);
        }
      }
      previous = item;
    }
  }
}
export {
  defineFileInputElements
};
