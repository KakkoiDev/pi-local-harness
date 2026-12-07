// src/date-picker.ts
import { datePicker } from "@ui-sdk/core/date-picker";
import { partState } from "@ui-sdk/core/renderer";
import {
  defineCalendarParts,
  renderCalendarParts,
  renderDefaultCalendar
} from "./calendar.js";
import {
  createParts,
  findOwner,
  ownButton,
  parseAttribute
} from "./define-element.js";
import { showDefaultText } from "./default-text.js";
import { element } from "./list.js";
import { popupKinds, popupState, sheetPortal } from "./popup.js";
var owner = "ui-date-picker";
function defineDatePickerElements() {
  createParts(datePicker, {
    root: {
      tag: owner,
      defaults: {
        showOutsideDays: true,
        closeOnSelect: true,
        dismissible: true
      },
      display: "block",
      formAssociated: true,
      kinds: popupKinds,
      // `unavailable` as a property takes any matcher, like `{ weekday: [0, 6] }`.
      properties: ["unavailable"],
      // container="#id" is found in the page by the portal, never passed on as a
      // selector. A disabled <ui-field> around it disables all of it, as a
      // disabled Field does in the other frameworks.
      options: (el) => ({
        container: void 0,
        ...el.closest("ui-field")?.hasAttribute("disabled") && {
          disabled: true
        }
      }),
      // The live `value` and `month` properties, as on a calendar.
      state: {
        value: {
          get: (api) => api.getValue(),
          set: (api, value) => api.setValue(value)
        },
        month: {
          get: (api) => api.getMonth(),
          set: (api, month) => api.setMonth(month)
        },
        ...popupState
      },
      api: [
        "getValue",
        "setValue",
        "clear",
        "getMonth",
        "setMonth",
        "previous",
        "next",
        "focus",
        "isOpen",
        "setOpen",
        "open",
        "close",
        "toggle"
      ],
      // container="#id" renders the popup there, and a sheet's viewport with it.
      portal: sheetPortal("ui-date-picker-viewport"),
      render(picker, instance) {
        if (!checkedForContent.has(picker)) {
          checkedForContent.add(picker);
          if (!picker.firstElementChild) {
            renderDefaultContent(picker);
          }
        }
        const cleanups = [
          renderCalendarParts(picker, instance),
          showDefaultText(
            picker,
            instance,
            "ui-date-picker-hint",
            () => partState(instance.part("hint", {})).placeholder
          )
        ];
        if (hasDefaultContent.has(picker)) {
          const update = () => matchInputs(picker, instance);
          update();
          cleanups.push(instance.subscribe(update));
        }
        return () => cleanups.forEach((cleanup) => cleanup?.());
      }
    },
    input: {
      tag: "ui-date-picker-input",
      display: "contents",
      target: textInput,
      context: (el) => ({
        id: parseAttribute("boolean", el.getAttribute("end")) ? "end" : "start"
      }),
      // The input's binding reads which end it holds once.
      rebind: ["end"]
    },
    trigger: {
      tag: "ui-date-picker-trigger",
      display: "contents",
      target: ownButton((button) => button.innerHTML = calendarIcon)
    },
    content: {
      tag: "ui-date-picker-content",
      display: "block",
      kinds: popupKinds,
      render(el) {
        const picker = findOwner(el, owner);
        if (picker && !el.firstElementChild) {
          renderDefaultCalendar(el, picker);
        }
      }
    },
    hint: "ui-date-picker-hint",
    clear: {
      tag: "ui-date-picker-clear",
      display: "contents",
      target: ownButton()
    },
    // `value` is a date, or a range's two dates separated by a comma.
    preset: {
      tag: "ui-date-picker-preset",
      display: "contents",
      target: ownButton(),
      context: (el) => ({ id: el.getAttribute("value") ?? "" })
    }
  });
  defineCalendarParts(datePicker, "ui-calendar");
}
var calendarIcon = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="1.5" /><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" /></svg>';
var checkedForContent = /* @__PURE__ */ new WeakSet();
var hasDefaultContent = /* @__PURE__ */ new WeakSet();
var renderedModes = /* @__PURE__ */ new WeakMap();
function renderDefaultContent(picker) {
  hasDefaultContent.add(picker);
  picker.append(
    element("ui-date-picker-input"),
    element("ui-date-picker-trigger"),
    element("ui-date-picker-content")
  );
}
function matchInputs(picker, instance) {
  const { mode } = instance.get();
  if (renderedModes.get(picker) === mode) {
    return;
  }
  renderedModes.set(picker, mode);
  const end = picker.querySelector(":scope > ui-date-picker-input[end]");
  if (mode !== "range") {
    return end?.remove();
  }
  if (!end) {
    picker.querySelector(":scope > ui-date-picker-input")?.after(element("ui-date-picker-input", { end: true }));
  }
}
function textInput(el) {
  const written = el.querySelector("input");
  if (written) {
    return written;
  }
  const input = element("input");
  el.append(input);
  return input;
}
export {
  defineDatePickerElements
};
