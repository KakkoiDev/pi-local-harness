// src/components/combobox/combobox-parts.ts
import { dev } from "#dev";
import { bindChipsOverflow } from "./combobox-chips.js";
import { CREATE } from "./combobox-api.js";
import { openerOf } from "../../foundation/popups/popup.js";
import { bindSheetInput } from "../../foundation/popups/presentation.js";
import {
  arrowPart,
  bindItem,
  emptyPart,
  formAttrs,
  groupLabelPart,
  hiddenInputPart,
  isDisabled,
  isLocked,
  itemIndicatorPart,
  noItems,
  optionGroupPart,
  optionSeparatorPart,
  listStepKeys,
  positionAttrs,
  rootPart,
  statusPart,
  valueInputPart,
  warnIfUnnamed
} from "../../foundation/lists/listbox-parts.js";
import { flagWhileBound, later } from "../../foundation/kernel/bound-keys.js";
import { takeTypedText } from "../../foundation/forms/form.js";
import { bindFieldName } from "../../foundation/lists/field-name.js";
import {
  inputState,
  listContentPart,
  listId,
  listPart
} from "../../foundation/lists/listbox-popup.js";
import {
  itemIconsFeature,
  optionIcon,
  rememberIcon
} from "../../foundation/lists/item-icon.js";
import {
  itemTextPart
} from "../../foundation/lists/listbox-search.js";
import { selectAllFeature } from "../../foundation/lists/listbox-select-all.js";
import { idPart, openAttrs } from "../../foundation/kernel/attrs.js";
import { formatLabels, listOf } from "../../foundation/lists/listbox-value.js";
import { bindPageLocale, localeOf } from "../../foundation/text/locale.js";
import { selects } from "../../foundation/kernel/selects.js";
import { direct, live } from "../../foundation/kernel/live.js";
import { pressKeepsFocus } from "../../foundation/focus/press-keeps-focus.js";
import { on } from "../../foundation/kernel/events.js";
function itemState(state, key, props, api) {
  const selected = api.internal.selection.isSelected(key, props.value);
  const maxReached = !selected && api.internal.maxReached();
  return {
    highlighted: state.highlighted === key,
    selected,
    disabled: !!props.disabled || maxReached,
    maxReached
  };
}
var unreadByItems = {
  open: [],
  mounted: [],
  value: [],
  initial: [],
  trigger: [],
  query: [],
  dirty: [],
  composingFrom: [],
  status: [],
  listed: [],
  labeled: [],
  inlineInput: [],
  multiple: [],
  maxSelected: [],
  disabled: [],
  readOnly: [],
  required: [],
  name: [],
  form: [],
  formDisabled: [],
  items: [],
  pending: [],
  error: [],
  labels: [],
  icons: [],
  pageLocale: [],
  mounts: [],
  settled: [],
  presentation: [],
  prepared: [],
  groupLabels: [],
  fieldName: [],
  visibleChips: [],
  payload: [],
  titled: [],
  named: [],
  described: [],
  modal: []
};
function contentState(state, { api }) {
  return {
    open: state.open,
    presentation: state.presentation,
    multiple: state.multiple,
    status: state.status,
    items: api.internal.listbox.visibleData()?.list ?? noItems
  };
}
function collapsed(state, api, value) {
  if (state.visibleChips === null) {
    return false;
  }
  return api.internal.selection.keys().indexOf(api.internal.keyOf(value)) >= state.visibleChips;
}
var overflowMemo = /* @__PURE__ */ new WeakMap();
var labelClicked = /* @__PURE__ */ new WeakSet();
function overflowState(state, api) {
  const all = api.internal.selection.labels();
  const labels = state.visibleChips === null ? [] : all.slice(state.visibleChips);
  const last = overflowMemo.get(api);
  if (last?.labels.length === labels.length && last.labels.every((label, index) => label === labels[index])) {
    return last;
  }
  const next = { count: labels.length, labels };
  overflowMemo.set(api, next);
  return next;
}
var comboboxSlots = (slot) => ({
  root: slot(rootPart({ focusOnSelfClick: false })),
  label: slot({
    attrs: (state, { id }) => ({
      id: `${id}-label`,
      for: `${id}-input`,
      ...formAttrs(state)
    }),
    // A label that isn't a native one for the input, like a custom element, focuses it all the same.
    press({ api, el }) {
      if (el instanceof HTMLLabelElement && el.control) {
        return;
      }
      api.focus();
    },
    bind: (el, { store }) => flagWhileBound(store, "labeled")
  }),
  input: slot({
    role: "combobox",
    focus: "native",
    // Escape closes the list through its layer, not here.
    keys: (state) => [
      ...listStepKeys,
      "Enter",
      "Tab",
      ...state.multiple ? ["Backspace", "ArrowLeft", "ArrowRight"] : []
    ],
    state: inputState,
    attrs: (state, { id }) => ({
      id: `${id}-input`,
      type: "text",
      value: state.query,
      autocomplete: "off",
      autocapitalize: "none",
      spellcheck: "false",
      "aria-autocomplete": "list",
      "aria-expanded": String(state.open),
      "aria-controls": state.mounted ? listId(state, id) : void 0,
      "aria-labelledby": state.labeled ? `${id}-label` : void 0,
      "aria-required": state.required ? "true" : void 0,
      readonly: state.readOnly ? "" : void 0,
      disabled: isDisabled(state) ? "" : void 0,
      ...openAttrs(state.open),
      ...formAttrs(state)
    }),
    live: live((state, { api }) => ({
      "aria-activedescendant": api.internal.activeDescendant(state)
    })),
    on: {
      input: (event, { api }) => api.internal.onInput(event),
      // Browsers differ on whether an `input` follows the end of a composition.
      compositionend: (event, { api }) => api.internal.onCompositionEnd(event),
      keydown: (event, { api }) => api.internal.onInputKeyDown(event),
      focusout(event, { api, store }) {
        const next = event.relatedTarget;
        if (!store.get().open) {
          return;
        }
        if (!next && store.get().presentation === "sheet") {
          return;
        }
        if (next && (api.internal.ownsElement(next) || api.internal.popup.element()?.contains(next))) {
          return;
        }
        if (!next && !document.hasFocus()) {
          return;
        }
        api.internal.hide({ reason: "focus-out", event });
      }
    },
    press({ api, el, store }, event) {
      if (store.get().open || el && labelClicked.has(el)) {
        return;
      }
      api.internal.show({ event, by: openerOf(event), reason: "trigger-press" });
    },
    bind(el, { api, id, store }) {
      bindPageLocale(el, (pageLocale) => store.set({ pageLocale }));
      bindFieldName(el, store, id);
      const { items, itemToLabel } = api.internal.options();
      if (!items && !itemToLabel) {
        queueMicrotask(
          () => api.internal.selection.needsItems(api.internal.hasValueIcon()) && api.internal.prepare()
        );
      }
      const input = el;
      let shown;
      const write = () => {
        const { query } = store.get();
        if (query === shown) {
          return;
        }
        shown = query;
        if (input.value !== query) {
          input.value = query;
        }
      };
      takeTypedText(
        input,
        () => [store.get().query],
        () => api.internal.typed(input.value, void 0, input.matches(":focus"))
      );
      write();
      if (dev) {
        warnIfUnnamed(
          el,
          "The input has no accessible name. Add a ComboboxLabel, a Field label or an aria-label.",
          { component: "combobox", id }
        );
      }
      const off = store.subscribe(write);
      let bound = true;
      let inline = false;
      later(store, (draft) => {
        inline = bound && !el.closest('[data-slot="combobox-content"]');
        if (inline) {
          draft.inlineInput = true;
        }
      });
      const offInline = () => {
        bound = false;
        later(store, (draft) => {
          if (inline) {
            draft.inlineInput = false;
          }
        });
      };
      const offSheet = bindSheetInput(el, {
        store,
        presentation: api.internal.presentation,
        open: (event) => api.internal.show({ event, by: "touch", reason: "trigger-press" })
      });
      const offLabel = on(
        el.ownerDocument,
        "click",
        (event) => {
          const target = event.composedPath()[0];
          if (target !== el && target.closest?.("label")?.control === el) {
            labelClicked.add(el);
            setTimeout(() => labelClicked.delete(el));
          }
        },
        { capture: true }
      );
      return () => {
        off();
        offInline();
        offSheet();
        offLabel();
      };
    }
  }),
  // A button that opens and closes the list. Out of the tab order beside an
  // input, since the input already does it, and in it when the input is in the popup.
  trigger: slot({
    state: inputState,
    attrs: (state, { id }) => ({
      type: "button",
      tabindex: state.inlineInput ? "-1" : void 0,
      "aria-expanded": String(state.open),
      "aria-controls": state.mounted ? listId(state, id) : void 0,
      disabled: isDisabled(state) ? "" : void 0,
      ...openAttrs(state.open),
      ...formAttrs(state)
    }),
    on: {
      ...pressKeepsFocus,
      keydown: (event, { api }) => api.internal.onTriggerKeyDown(event)
    },
    // An input inside the popup binds only when it opens, so the trigger reads the page's language too.
    bind(el, { store }) {
      bindPageLocale(el, (pageLocale) => store.set({ pageLocale }));
    },
    press({ api, store }, event) {
      api.internal.inputElement()?.focus({ preventScroll: true });
      if (store.get().open) {
        return api.internal.hide({ reason: "trigger-press", event });
      }
      const by = openerOf(event);
      api.internal.show({ event, by, reason: "trigger-press" });
    }
  }),
  content: slot({
    ...listContentPart(),
    state: contentState
  }),
  // The full-screen element a list presented as a sheet sits in, and the
  // header at the top of the content that the input moves into while the
  // sheet is open. The adapters render both, inside the content's.
  viewport: slot({ present: (state) => state.presentation === "sheet" }),
  header: slot({
    present: (state) => state.presentation === "sheet" && state.open
  }),
  list: slot({
    ...listPart(),
    state: contentState
  }),
  item: slot({
    role: "option",
    focus: "active-descendant",
    props: {
      label: "string",
      keywords: "list",
      disabled: "boolean",
      index: "number",
      value: "key",
      // Internal: passed by renderers, from the group it's inside.
      group: { kind: "string", from: "group.id" }
    },
    selects: selects({
      highlighted: ({ key }) => [key],
      listing: ({ key }) => [key],
      ...unreadByItems
    }),
    state: (state, { key, props, api }) => itemState(state, key, props, api),
    attrs: (state, { id, key, props, api }) => {
      const { selected, disabled } = itemState(state, key, props, api);
      const shown = api.internal.listbox.matches(key, props);
      return {
        id: `${id}-option-${idPart(key)}`,
        // Real focus reaches items only after a screen reader's tap moved it into the list.
        tabindex: state.focusInList ? "-1" : void 0,
        "aria-selected": String(selected),
        "aria-disabled": disabled ? "true" : void 0,
        ...positionAttrs(props.index, api.internal.listbox),
        hidden: shown ? void 0 : "",
        "data-selected": selected ? "" : void 0,
        "data-disabled": disabled ? "" : void 0
      };
    },
    // Typing hides options without rendering them.
    direct: direct(["hidden"]),
    live: live((state, { key }) => ({
      "data-highlighted": state.highlighted === key ? "" : void 0
    })),
    on: {
      ...pressKeepsFocus,
      pointermove: (event, { api, key }) => api.internal.hover(key, event)
    },
    press: ({ api, key }, event) => api.internal.choose(key, event),
    bind(el, context) {
      return bindItem(el, context);
    }
  }),
  // The item's text, with what the input's text matched in `<mark>`.
  "item-text": slot(
    itemTextPart()
  ),
  "item-indicator": slot(
    itemIndicatorPart()
  ),
  group: slot(optionGroupPart()),
  "group-label": slot(groupLabelPart()),
  separator: slot(optionSeparatorPart()),
  empty: slot(emptyPart()),
  status: slot(statusPart()),
  clear: slot({
    props: { keepMounted: "boolean" },
    present: (state, { props }) => !!props.keepMounted || (listOf(state.value).length > 0 || state.query !== "") && !isLocked(state),
    state: (state) => ({ disabled: isLocked(state) }),
    attrs: (state) => ({
      type: "button",
      disabled: isDisabled(state) ? "" : void 0,
      "data-disabled": isLocked(state) ? "" : void 0
    }),
    on: pressKeepsFocus,
    press({ api }) {
      api.clear({ reason: "clear-press" });
      api.internal.inputElement()?.focus({ preventScroll: true });
    }
  }),
  // The selected value, for rendering chips or a summary. Renders no element of its own.
  value: slot({
    props: { maxLabels: "number", getMoreLabel: "value" },
    state: (state, { api, props }) => {
      const labels = api.internal.selection.labels();
      return {
        value: state.value,
        labels,
        label: formatLabels(labels, props, localeOf(state))
      };
    }
  }),
  arrow: slot(arrowPart()),
  "form-input": slot(hiddenInputPart("form-input")),
  "value-input": slot(valueInputPart())
});
var comboboxSlot = (definition) => definition;
var comboboxSelectAll = /* @__PURE__ */ selectAllFeature({
  focus: "active-descendant"
});
var comboboxItemIcons = /* @__PURE__ */ (() => itemIconsFeature({
  component: "combobox",
  ...optionIcon,
  register: rememberIcon
}))();
var comboboxCreate = /* @__PURE__ */ (() => ({
  slots: {
    // An option that creates an item from the input's text.
    create: comboboxSlot({
      // `onCreate`'s Promise makes the option pending. `text` is internal: passed by renderers.
      props: { onCreate: "action", minLength: "number", text: "boolean" },
      present: (state, { api, props }) => api.internal.createShown(state, props),
      role: "option",
      focus: "active-descendant",
      state: (state) => ({
        query: state.query.trim(),
        highlighted: state.highlighted === CREATE,
        pending: state.pending,
        error: state.error
      }),
      attrs: (state, { id }) => ({
        id: `${id}-create`,
        "aria-selected": "false",
        "aria-disabled": state.pending ? "true" : void 0,
        "aria-busy": state.pending ? "true" : void 0,
        "data-pending": state.pending ? "" : void 0
      }),
      live: live((state) => ({
        "data-highlighted": state.highlighted === CREATE ? "" : void 0
      })),
      on: {
        ...pressKeepsFocus,
        pointermove(event, { api, store }) {
          if (event.pointerType === "touch" || store.get().highlighted === CREATE) {
            return;
          }
          api.internal.listbox.highlight(CREATE, { event });
        }
      },
      press: ({ api }, event) => api.internal.create(event),
      bind(el, { api, store, props }) {
        const unregister = api.internal.listbox.register(CREATE, el, () => ({
          value: CREATE,
          label: el.textContent ?? "",
          pinned: true
        }));
        if (!props.text) {
          return unregister;
        }
        const write = () => {
          const text = `Create \u201C${store.get().query.trim()}\u201D`;
          if (el.textContent !== text) {
            el.textContent = text;
          }
        };
        write();
        const unsubscribe = store.subscribe(write);
        return () => {
          unsubscribe();
          unregister();
        };
      }
    })
  }
}))();
var comboboxChips = /* @__PURE__ */ (() => ({
  slots: {
    // The selected values as chips, around the input. Pressing the empty space focuses the input.
    chips: comboboxSlot({
      role: "toolbar",
      keys: { none: "Each chip handles the arrows that move between chips." },
      // Named by the combobox's label, like the input the chips sit around.
      attrs: (state, { id }) => ({
        "aria-orientation": "horizontal",
        "aria-labelledby": state.labeled ? `${id}-label` : void 0,
        ...formAttrs(state)
      }),
      // A Field's label names the input by writing to it, so the chips take
      // that name too, unless the combobox's label or the author names them.
      bind(el, { api, store }) {
        let wrote;
        const write = () => {
          const own = el.getAttribute("aria-labelledby") ?? void 0;
          if (store.get().labeled || own !== wrote) {
            return;
          }
          const name = el.hasAttribute("aria-label") ? void 0 : api.internal.inputElement()?.getAttribute("aria-labelledby") ?? void 0;
          if (name === wrote) {
            return;
          }
          wrote = name;
          if (name) {
            el.setAttribute("aria-labelledby", name);
          } else {
            el.removeAttribute("aria-labelledby");
          }
        };
        write();
        const unsubscribe = store.subscribe(write);
        const observer = typeof MutationObserver === "undefined" ? void 0 : new MutationObserver(write);
        observer?.observe(el, {
          attributeFilter: ["aria-labelledby", "aria-label"],
          childList: true,
          subtree: true
        });
        return () => {
          unsubscribe();
          observer?.disconnect();
        };
      },
      on: {
        pointerdown(event, { api, el }) {
          if (event.target !== el) {
            return;
          }
          event.preventDefault();
          api.internal.inputElement()?.focus();
        }
      }
    }),
    chip: comboboxSlot({
      // A group named by its value's label alone, around its remove button.
      // Delete or Backspace removes it.
      role: "group",
      props: { value: "string" },
      state: (state, { props, api }) => ({
        value: props.value,
        label: api.internal.selection.labelOf(props.value),
        disabled: isLocked(state)
      }),
      attrs: (state, { props, api }) => ({
        // Collapsed into the overflow part, past the chips that fit.
        hidden: collapsed(state, api, props.value) ? "" : void 0,
        "aria-label": api.internal.selection.labelOf(props.value) || void 0,
        tabindex: "-1",
        "aria-disabled": isDisabled(state) ? "true" : void 0,
        "data-disabled": isLocked(state) ? "" : void 0,
        "data-value": api.internal.keyOf(props.value)
      }),
      on: {
        keydown: (event, { api, el, props }) => api.internal.onChipKeyDown(event, el, props.value)
      }
    }),
    "chip-remove": comboboxSlot({
      // Removes the chip it's inside.
      props: { value: { kind: "string", from: "chip" } },
      state: (state) => ({ disabled: isLocked(state) }),
      attrs: (state) => ({
        type: "button",
        tabindex: "-1",
        disabled: isDisabled(state) ? "" : void 0,
        "data-disabled": isLocked(state) ? "" : void 0
      }),
      on: pressKeepsFocus,
      press({ api, props }, event) {
        api.internal.remove(props.value, event);
        api.internal.inputElement()?.focus({ preventScroll: true });
      }
    }),
    // How many chips don't fit, once some collapse: "+2 more". It's always in
    // the page, hidden while every chip fits, so its width is known.
    "chips-overflow": comboboxSlot({
      // Internal: passed by renderers.
      props: { text: "boolean" },
      state: (state, { api }) => overflowState(state, api),
      attrs: (state) => ({
        hidden: state.visibleChips === null ? "" : void 0
      }),
      bind(el, { api, store, props }) {
        let unbind = () => {
        };
        let active = true;
        queueMicrotask(() => {
          const container = api.internal.chipsElement();
          if (!active || !container) {
            return;
          }
          unbind = bindChipsOverflow(container, {
            chips: () => api.internal.chipElements(),
            overflow: el,
            input: api.internal.inputElement,
            report: api.internal.setVisibleChips,
            subscribe: store.subscribe
          });
        });
        const write = () => {
          const text = `+${overflowState(store.get(), api).count} more`;
          if (el.textContent !== text) {
            el.textContent = text;
          }
        };
        if (props.text) {
          write();
        }
        const unsubscribe = props.text ? store.subscribe(write) : void 0;
        return () => {
          active = false;
          unsubscribe?.();
          unbind();
          api.internal.setVisibleChips(null);
        };
      }
    })
  }
}))();
export {
  comboboxChips,
  comboboxCreate,
  comboboxItemIcons,
  comboboxSelectAll,
  comboboxSlots
};
