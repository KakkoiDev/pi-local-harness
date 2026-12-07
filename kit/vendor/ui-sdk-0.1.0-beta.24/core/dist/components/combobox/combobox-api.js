// src/components/combobox/combobox-api.ts
import { afterBind } from "../../foundation/kernel/after-bind.js";
import "../../foundation/lists/async-options.js";
import { createComboboxKeyboard } from "./combobox-keyboard.js";
import {
  modalityOf,
  restoreFocus,
  trackModality
} from "../../foundation/kernel/modality.js";
import "../../foundation/lists/field-name.js";
import { deriveOpen } from "../../foundation/popups/popup.js";
import {
  createPopup
} from "../../foundation/popups/create-popup.js";
import { comboboxPreset } from "../../foundation/popups/popup-presets.js";
import { normalize } from "../../foundation/text/typeahead.js";
import { dispatchChange, formInternals } from "../../foundation/forms/form.js";
import {
  createFilteredListbox,
  flattenData,
  highlightedValue,
  highlightFromCode,
  itemKey
} from "../../foundation/lists/listbox.js";
import {
  keepListing,
  noListing
} from "../../foundation/lists/listbox-listing.js";
import { isDisabled } from "../../foundation/lists/listbox-parts.js";
import {
  announceResults,
  createLoadMore,
  describeList,
  matchMode,
  opensIntoList
} from "../../foundation/lists/listbox-search.js";
import { announce } from "../../foundation/platform/announce.js";
import { isSelectAll, optionId } from "../../foundation/lists/listbox-keys.js";
import { announcePending, isPromise } from "../../foundation/kernel/action.js";
import "../../foundation/lists/item-icon.js";
import {
  createValueSelection,
  listOf
} from "../../foundation/lists/listbox-value.js";
import {
  changeSource,
  createChange
} from "../../foundation/kernel/input-source.js";
import { createDetails } from "../../foundation/kernel/details.js";
import { log } from "../../foundation/kernel/change.js";
import {
  composingInput,
  endComposition
} from "../../foundation/lists/composition.js";
import { watchers } from "../../foundation/kernel/watchers.js";
import { elements } from "../../foundation/kernel/elements.js";
import { deriveFromOptions } from "../../foundation/kernel/derive.js";
import { keepsValueOnReset } from "../../foundation/forms/value.js";
var CREATE = "\0create";
var controlSlots = ["input", "chips", "trigger", "clear", "label"];
function initialQuery(options, value, rendered) {
  const first = listOf(value)[0];
  if (first === void 0 || options.multiple) {
    return "";
  }
  const toKey = (item) => itemKey(item, options.itemToValue);
  const key = toKey(first);
  return options.itemToLabel?.(first) ?? (options.items && flattenData(options.items, toKey).find((entry) => entry.key === key)?.label) ?? rendered?.(key) ?? (typeof first === "string" ? first : key);
}
function initialComboboxState(options) {
  const empty = () => options.multiple ? [] : null;
  const value = options.value !== void 0 ? options.value : options.defaultValue ?? empty();
  return {
    open: options.defaultOpen ?? false,
    mounted: options.open ?? options.defaultOpen ?? false,
    value,
    initial: options.defaultValue ?? empty(),
    highlighted: null,
    trigger: null,
    query: options.query ?? options.defaultQuery ?? initialQuery(options, value),
    dirty: false,
    composingFrom: null,
    status: options.status ?? "idle",
    listed: false,
    labeled: false,
    fieldName: null,
    inlineInput: false,
    multiple: !!options.multiple,
    maxSelected: options.maxSelected,
    disabled: !!options.disabled,
    readOnly: !!options.readOnly,
    required: !!options.required,
    name: options.name,
    form: options.form,
    formDisabled: false,
    items: options.items,
    pending: false,
    error: void 0,
    labels: 0,
    icons: 0,
    pageLocale: null,
    mounts: 0,
    settled: false,
    presentation: "popover",
    prepared: false,
    focusInList: false,
    groupLabels: [],
    visibleChips: null,
    listing: noListing,
    payload: void 0,
    titled: false,
    described: false,
    modal: false
  };
}
function syncComboboxState(options) {
  return {
    multiple: !!options.multiple,
    maxSelected: options.maxSelected,
    disabled: !!options.disabled,
    readOnly: !!options.readOnly,
    required: !!options.required,
    name: options.name,
    form: options.form,
    status: options.status ?? "idle",
    items: options.items,
    ...options.defaultValue === void 0 ? {} : { initial: options.defaultValue },
    ...options.open === void 0 ? {} : { open: options.open },
    ...options.value === void 0 ? {} : { value: options.value },
    ...options.query === void 0 ? {} : { query: options.query }
  };
}
function announceRemoved(label, announcement) {
  const message = (announcement ?? describeList)({ type: "removed", label });
  if (message) {
    announce(message);
  }
}
function comboboxApiBody(context) {
  const { id, store, options, element } = context;
  announcePending(context, () => store.get().pending);
  deriveOpen(
    context,
    ["highlighted", "focusInList"],
    (open) => open ? void 0 : { highlighted: null, focusInList: false }
  );
  deriveFromOptions(context, ["query"], (synced, state, next) => {
    if (state.dirty || next.multiple || next.query !== void 0 || committing) {
      return;
    }
    if ("value" in synced && synced.value !== state.value) {
      const label = initialQuery(next, synced.value, listbox.labelOf);
      if (label === state.query) {
        return;
      }
      shownQuery = { from: state.query, to: label };
      return { query: label };
    }
    if (synced.items === state.items) {
      return;
    }
    const first = listOf(state.value)[0];
    if (first === void 0 || state.query !== itemKey(first, next.itemToValue)) {
      return;
    }
    return { query: initialQuery(next, first) };
  });
  const change = createChange(context);
  let mountsQueued = false;
  let openedBy = "imperative";
  let committing = false;
  let pendingHighlight = null;
  let placed = null;
  let settling = false;
  let shownQuery = null;
  let session = 0;
  let clearedValue = null;
  const toKey = (value) => itemKey(value, options().itemToValue);
  const inputElement = () => element("input");
  const anchorElement = () => element("chips") ?? element("input");
  const contentElement = () => popup.element() ?? element("content");
  const editable = () => {
    const state = store.get();
    return !isDisabled(state) && !state.readOnly;
  };
  const maxReached = () => {
    const { multiple, maxSelected } = store.get();
    return multiple && maxSelected !== void 0 && selection.values().length >= maxSelected;
  };
  let emptyBeforeComposition = false;
  const filterQuery = () => {
    const { query, dirty, multiple, composingFrom } = store.get();
    return composingFrom ?? (multiple || dirty ? query : "");
  };
  const loadMore = createLoadMore({
    count: () => listbox.count(),
    status: () => store.get().status,
    onLoadMore: () => options().onLoadMore
  });
  const listbox = createFilteredListbox({
    store,
    focus: () => store.get().focusInList ? "real" : "virtual",
    items: () => store.get().items,
    emptyItems: () => options().emptyItems,
    // While the input is empty, not while it shows the value's label.
    showEmpty: () => store.get().composingFrom === null ? !store.get().query.trim() : emptyBeforeComposition,
    toKey,
    filter: () => options().filter ?? "contains",
    rank: () => typeof options().filter === "function",
    query: filterQuery,
    loop: () => options().loop ?? true,
    skipDisabled: true,
    active: () => store.get().open,
    blocked: (entry) => !entry.pinned && maxReached() && !selection.isSelected(entry.key, entry.value),
    onHighlight: (key, index, event) => options().onHighlight?.(
      key === null || key.startsWith("\0") ? null : listbox.valueOf(key) ?? null,
      {
        index,
        event
      }
    ),
    onLastReached: loadMore.reached,
    container: () => element("list") ?? contentElement(),
    scrollRoot: contentElement,
    // Parts that depend on the list, like the empty message, groups and
    // aria-activedescendant, update once per batch of items mounting.
    onRegister() {
      if (mountsQueued) {
        return;
      }
      mountsQueued = true;
      afterBind(() => {
        mountsQueued = false;
        store.set({ mounts: store.get().mounts + 1 });
      });
    }
  });
  const selection = createValueSelection({
    store,
    options,
    listbox,
    toKey,
    onDestroy: context.onDestroy
  });
  keepListing(store, listbox, {
    entry: (key, value) => selection.isSelected(key, value) ? "s" : maxReached() ? "f" : "",
    selectedKeys: () => options().isItemEqualToValue || maxReached() ? void 0 : selection.keys(),
    inputs: () => [
      store.get().value,
      store.get().multiple,
      store.get().maxSelected
    ]
  });
  const hooks = {};
  function ownsElement(target) {
    return controlSlots.some(
      (slot) => elements(context, slot).some(({ el }) => el.contains(target))
    );
  }
  const kit = createPopup(context, {
    preset: comboboxPreset,
    rules: () => ({
      trigger: anchorElement,
      // Focus is in the input already.
      returnFocus: false,
      contains: (target) => ownsElement(target),
      onOpenChange(open, closed) {
        if (open) {
          return;
        }
        session++;
        pendingHighlight = placed = null;
        store.set({ highlighted: null, focusInList: false });
        if (closed) {
          revertQuery(closed.reason);
        }
      },
      onShow() {
        const el = element("content");
        if (el) {
          return trackModality(el, modalityOf(openedBy), () => [inputElement()]);
        }
      },
      open({ event, by }, open) {
        if (!editable()) {
          return;
        }
        openedBy = by === "touch" && presentation.resolve() !== "sheet" ? "pointer" : by ?? "imperative";
        store.set({
          focusInList: opensIntoList(event) && event?.target !== inputElement()
        });
        open(openedBy);
      },
      // Unless it left, or a screen reader moved it into the list, which hands it back to the input.
      close(_, close) {
        const inList = store.get().focusInList && !!contentElement()?.contains(document.activeElement);
        close();
        const input = inputElement();
        if (inList && input && !store.get().open) {
          restoreFocus(input);
        }
      }
    })
  });
  const { control, popup } = kit.internal;
  const presentation = kit.internal.presentation;
  const { show, hide } = control;
  function setQuery(query, {
    reason = "imperative",
    event,
    dirty = false,
    composing = false
  } = {}) {
    store.set({ dirty });
    return change("query", query, { reason, event, composing });
  }
  function reportQuery({ from, to }) {
    const details = createDetails(
      { reason: "imperative", composing: false },
      changeSource("imperative")
    );
    log(context, "query", to, details);
    options().onQueryChange?.(to, details);
    watchers.change?.(id, "query", to, details, from);
  }
  function commit(value, reason, event) {
    committing = true;
    try {
      return setValue(value, { reason, event });
    } finally {
      committing = false;
    }
  }
  function selectedLabel() {
    const value = selection.values()[0];
    return value === void 0 ? "" : selection.labelOf(value);
  }
  function commitCustom(reason, event) {
    const query = store.get().query.trim();
    if (!query) {
      return false;
    }
    listbox.remember(toKey(query), query, query);
    if (store.get().multiple) {
      if (!selection.isSelected(toKey(query), query) && !maxReached()) {
        setValue([...selection.values(), query], {
          reason: "input-change",
          event
        });
      }
      if (!options().keepQuery) {
        setQuery("", { reason, event });
      }
      return true;
    }
    if (commit(query, "input-change", event)) {
      store.set({ dirty: false });
    } else {
      setQuery(selectedLabel(), { reason, event });
    }
    return true;
  }
  function revertQuery(reason) {
    const cleared = clearedValue;
    clearedValue = null;
    const { dirty, multiple } = store.get();
    if (!multiple && dirty && options().allowCustomValue && commitCustom(reason)) {
      return;
    }
    if (multiple) {
      if (!options().keepQuery && store.get().query) {
        setQuery("", { reason });
      }
      return;
    }
    if (!dirty) {
      return;
    }
    if (cleared && reason === "escape-key" && !selection.values().length) {
      commit(cleared.value, "escape-key");
    }
    setQuery(selectedLabel(), { reason });
  }
  const formElement = () => {
    const root = element("root");
    if (formInternals(root)) {
      return root;
    }
    return element("form-input");
  };
  function setValue(value, {
    reason = "imperative",
    event
  } = {}) {
    const state = store.get();
    if (reason !== "reset" && (isDisabled(state) || state.readOnly)) {
      return false;
    }
    selection.stopRestoring();
    const done = change("value", value, { reason, event });
    if (done && reason !== "reset" && reason !== "restore") {
      dispatchChange(formElement());
    }
    return done;
  }
  function autoTarget() {
    const mode = options().autoHighlight;
    const list = listbox.entries().filter((entry) => !isSelectAll(entry.key) && !entry.disabled);
    const items = list.filter((entry) => !entry.pinned);
    if (filterQuery()) {
      return mode ? (items[0] ?? list[0])?.key ?? null : void 0;
    }
    if (mode !== "always" && mode !== "selected") {
      return void 0;
    }
    const selected = items.find(
      (entry) => selection.isSelected(entry.key, entry.value)
    );
    if (mode === "selected") {
      return selected?.key;
    }
    return (selected ?? items[0])?.key ?? null;
  }
  function settleHighlight(fresh = true) {
    const current = store.get().highlighted;
    const kept = current !== null && listbox.entries().some((entry) => entry.key === current);
    const target = autoTarget();
    const follows = target !== void 0 && (fresh || !kept || current === placed);
    const next = follows ? target : kept ? current : null;
    settling = true;
    try {
      if (next !== current) {
        listbox.highlight(next);
      }
    } finally {
      settling = false;
    }
    if (follows) {
      placed = target;
    }
  }
  function choose(key, event) {
    if (key === CREATE) {
      return create(event);
    }
    if (isSelectAll(key)) {
      if (editable()) {
        hooks.choose?.(key, event);
      }
      return;
    }
    const entry = listbox.find(key);
    const state = store.get();
    if (!entry || listbox.disabled(entry) || !editable()) {
      return;
    }
    listbox.remember(key, entry.label, entry.value);
    if (state.multiple) {
      if (!setValue(selection.toggled(key, entry.value), {
        reason: "item-press",
        event
      })) {
        return;
      }
      if (!options().keepQuery && state.query) {
        setQuery("", { reason: "item-press", event });
      } else {
        store.set({ dirty: false });
      }
      return;
    }
    const chosen = commit(entry.value, "item-press", event);
    setQuery(chosen ? entry.label : selectedLabel(), {
      reason: "item-press",
      event
    });
    hide({ reason: "item-press", event });
  }
  function remove(value, event) {
    if (!editable()) {
      return;
    }
    if (setValue(selection.without(toKey(value)), {
      reason: "remove-press",
      event
    })) {
      announceRemoved(selection.labelOf(value), options().announcement);
    }
  }
  function itemLabelled(query, candidates) {
    const needle = normalize(query);
    return candidates.find(
      (entry) => !entry.pinned && normalize(entry.label) === needle
    );
  }
  function createProps() {
    return elements(context, "create")[0]?.props ?? context.props("create") ?? {};
  }
  function createShown(state, props) {
    const query = state.query.trim();
    if (isDisabled(state) || state.readOnly) {
      return false;
    }
    if (query.length < Math.max(1, props.minLength ?? 1)) {
      return false;
    }
    if (!state.multiple && !state.dirty) {
      return false;
    }
    return !itemLabelled(query, listbox.dataItems() ?? listbox.entries());
  }
  function create(event) {
    const state = store.get();
    if (state.pending) {
      return;
    }
    const props = createProps();
    if (!createShown(state, props)) {
      return;
    }
    const started = session;
    const result = props.onCreate?.(state.query.trim());
    const done = () => {
      if (!store.get().multiple) {
        if (started === session) {
          hide({ reason: "item-press", event });
        }
      } else if (!options().keepQuery && store.get().query === state.query) {
        setQuery("", { reason: "item-press", event });
      }
    };
    if (!isPromise(result)) {
      store.set({ error: void 0 });
      return done();
    }
    store.set({ pending: true, error: void 0 });
    result.then(
      () => {
        store.set({ pending: false });
        done();
      },
      (error) => store.set({ pending: false, error })
    );
  }
  function typed(text, event, focused = true) {
    const state = store.get();
    if (!editable()) {
      return;
    }
    const input = inputElement();
    if (store.get().composingFrom === null) {
      emptyBeforeComposition = !store.get().query.trim();
    }
    const composing = composingInput(store, event, filterQuery);
    if (!setQuery(text, {
      reason: "input-change",
      event,
      dirty: true,
      composing
    }) && input && input.value !== store.get().query) {
      input.value = store.get().query;
    }
    const selected = selection.values()[0];
    if (!state.multiple && text === "" && selected !== void 0 && setValue(null, { reason: "input-change", event })) {
      clearedValue = { value: selected };
    }
    if (!focused) {
      revertQuery("focus-out");
    } else if (!store.get().open) {
      if (options().autoHighlight && text) {
        pendingHighlight = "first";
      }
      show({ event, by: "keyboard", reason: "input-change" });
    }
    settleHighlight();
  }
  const keyboard = createComboboxKeyboard({
    store,
    listbox,
    selection,
    show,
    hide,
    choose,
    create,
    remove,
    itemLabelled,
    commitCustom,
    hasCreate: () => elements(context, "create").length > 0,
    focusInput: () => {
      store.set({ focusInList: false });
      inputElement()?.focus({ preventScroll: true });
    },
    allowCustomValue: () => !!options().allowCustomValue,
    // Chips collapsed into an overflow part can't be reached.
    chips: () => elements(context, "chip").flatMap(({ el }) => el.hidden ? [] : [el]),
    inputElement,
    highlightOnOpen: (target) => pendingHighlight = target
  });
  announceResults({
    store,
    query: filterQuery,
    count: () => listbox.count(),
    loading: () => store.get().status === "loading",
    shown: () => store.get().open,
    silent: () => elements(context, "status").length > 0,
    empty: () => elements(context, "empty").length > 0,
    announcement: () => options().announcement
  });
  const api = {
    id,
    ...kit,
    getValue: () => store.get().value,
    setValue: (value, { reason, event } = {}) => setValue(value, { reason, event }),
    clear: ({
      reason = "imperative",
      event
    } = {}) => {
      if (!editable()) {
        return false;
      }
      const selected = listOf(store.get().value).length > 0;
      if (selected && !setValue(selection.empty(), { reason, event })) {
        return false;
      }
      clearedValue = null;
      const emptied = setQuery("", {
        reason: reason === "clear-press" ? "clear-press" : "imperative",
        event
      });
      return selected || emptied;
    },
    getQuery: () => store.get().query,
    setQuery: (query, {
      reason = "imperative",
      event
    } = {}) => {
      const changed = setQuery(query, { reason, event, dirty: true });
      settleHighlight();
      return changed;
    },
    getHighlighted: () => highlightedValue(listbox, store.get().highlighted),
    highlight: (value) => store.get().open && highlightFromCode(
      listbox,
      value === null ? null : toKey(value),
      store.get().highlighted
    ),
    focus: () => inputElement()?.focus(),
    // Internal. Used by slots and adapters.
    internal: {
      options,
      // Read by the agent bridge, which takes text that isn't an item only with it.
      allowCustomValue: () => !!options().allowCustomValue,
      listbox,
      selection,
      hooks,
      store,
      // The icons of items, once an item icon part registers them.
      get icons() {
        return hooks.icons;
      },
      changeValue: setValue,
      presentation,
      contentElement,
      // Whether a value icon rendered, which copies the selected item's icon.
      hasValueIcon: () => context.props("value-icon") !== void 0,
      // Renders the items hidden once, so a value learns its label and icon from its item.
      prepare: () => store.get().prepared || store.set({ prepared: true }),
      popup,
      show,
      hide,
      choose,
      remove,
      create,
      createShown: (state, props = createProps()) => createShown(state, props),
      maxReached,
      typed,
      onInput: (event) => typed(event.target.value, event),
      onCompositionEnd: (event) => {
        const text = event.target.value;
        if (text === store.get().query) {
          endComposition(context, store, "query", text, event);
          settleHighlight();
        } else {
          typed(text, event);
        }
      },
      onInputKeyDown: keyboard.onInputKeyDown,
      onListKeyDown: keyboard.onListKeyDown,
      onChipKeyDown: keyboard.onChipKeyDown,
      onTriggerKeyDown: keyboard.onTriggerKeyDown,
      loadMore,
      limit: () => store.get().multiple ? store.get().maxSelected : void 0,
      matchQuery: filterQuery,
      matchMode: () => matchMode(options().filter ?? "contains"),
      // The pointer highlights what it moves onto. Touch never does, since a finger scrolling past isn't choosing.
      hover(key, event) {
        if (event.pointerType === "touch" || !store.get().open || listbox.isItemDisabled(key)) {
          return;
        }
        if (store.get().highlighted !== key) {
          listbox.highlight(key, { event });
        }
      },
      chipsElement: () => element("chips"),
      // The chips in the page, in order.
      chipElements: () => elements(context, "chip").map(({ el }) => el),
      setVisibleChips: (visibleChips) => store.get().visibleChips !== visibleChips && store.set({ visibleChips }),
      ownsElement,
      inputElement,
      controlElement: inputElement,
      anchorElement,
      arrowElement: () => element("arrow"),
      filterQuery,
      keyOf: toKey,
      isSelected: selection.isSelected,
      labelOf: selection.labelOf,
      labels: selection.labels,
      queueLabels: selection.queueLabels,
      // Before the items mount, like on the server, the adapter finds the
      // value's labels among its children, and the input shows the label.
      learnLabels(find) {
        if (selection.learn(find)) {
          showArrivedLabel();
        }
      },
      serialized: selection.keys,
      // Where focus goes once the list opens: it stays in the input, unless a
      // screen reader's tap moved it into the list, to the selected item or the first.
      initialFocus() {
        const target = pendingHighlight;
        pendingHighlight = null;
        if (!store.get().focusInList) {
          const mode = options().autoHighlight;
          if (mode === "always" || mode === "selected" && autoTarget() !== void 0) {
            settleHighlight(false);
          } else if (target === "first" && options().autoHighlight && filterQuery()) {
            settleHighlight();
          } else if (target) {
            listbox.move(target);
          }
          return store.get().presentation === "sheet" ? inputElement() : void 0;
        }
        const list = listbox.entries().filter((entry) => !entry.pinned && !entry.disabled);
        const item = list.find((entry) => selection.isSelected(entry.key, entry.value)) ?? list[0];
        if (!item) {
          return contentElement();
        }
        listbox.highlight(item.key, { focus: false });
        return listbox.element(item.key) ?? contentElement();
      },
      // Whether no item matches. Composed items register once the content binds, so until then it's not known.
      isEmpty: (state) => (!!state.items || state.settled) && listbox.count() === 0,
      // How many items match, leaving out the create and select-all options.
      itemCount: () => listbox.count(),
      itemProps: (key) => context.props("item", key),
      contentProps: (key) => kit.internal.contentProps(key),
      // The id aria-activedescendant points at, once that element is in the page.
      // None while real focus is in the list.
      activeDescendant(state) {
        const { highlighted: highlighted2 } = state;
        if (!state.open || state.focusInList || highlighted2 === null) {
          return void 0;
        }
        if (!listbox.element(highlighted2)?.isConnected) {
          return void 0;
        }
        return optionId(id, highlighted2);
      },
      // Web components read `default-value` as keys when items come later. Once
      // they arrive, a value that still names them takes their values, with no
      // change: it's still the default.
      adoptValue: (value) => store.set({ value }),
      reset() {
        if (keepsValueOnReset(options().value, options().defaultValue)) {
          return;
        }
        const initial = store.get().initial;
        setValue(initial, { reason: "reset" });
        const first = listOf(initial)[0];
        setQuery(
          store.get().multiple || first === void 0 ? "" : selection.labelOf(first),
          {
            reason: "reset"
          }
        );
      },
      setFormDisabled(formDisabled) {
        store.set({ formDisabled });
      },
      // The browser restores a disabled or read-only control too, as a native one.
      restore(saved) {
        selection.restore(
          saved,
          (value) => change("value", value, { reason: "restore" })
        );
      }
    }
  };
  function showArrivedLabel() {
    const { value, multiple, dirty, query } = store.get();
    const first = listOf(value)[0];
    if (multiple || dirty || first === void 0 || options().query !== void 0) {
      return;
    }
    const label = selection.labelOf(first);
    if (query === toKey(first) && label !== query) {
      store.set({ query: label });
    }
  }
  let highlighted = store.get().highlighted;
  store.subscribe(() => {
    if (store.get().highlighted === highlighted) {
      return;
    }
    highlighted = store.get().highlighted;
    if (!settling) {
      placed = null;
    }
  });
  let autoMode = options().autoHighlight;
  context.onOptions((next) => {
    if (next.autoHighlight === autoMode) {
      return;
    }
    autoMode = next.autoHighlight;
    queueMicrotask(() => {
      if (store.get().open) {
        settleHighlight(false);
      }
    });
  });
  let listed = {
    items: store.get().items,
    mounts: store.get().mounts,
    query: store.get().query
  };
  store.subscribe(() => {
    const { items, mounts, query } = store.get();
    if (items === listed.items && mounts === listed.mounts && query === listed.query) {
      return;
    }
    listed = { items, mounts, query };
    queueMicrotask(() => {
      if (store.get().open) {
        settleHighlight(false);
      }
    });
  });
  let previousValue = store.get().value;
  let previousLabels = store.get().labels;
  store.subscribe(() => {
    const { value, multiple, dirty, labels } = store.get();
    if (labels !== previousLabels) {
      previousLabels = labels;
      showArrivedLabel();
    }
    if (value === previousValue) {
      return;
    }
    previousValue = value;
    if (selection.needsItems(false) && !store.get().items && !options().itemToLabel && !store.get().prepared) {
      store.set({ prepared: true });
    }
    const shown = shownQuery;
    shownQuery = null;
    if (shown && store.get().query === shown.to) {
      return reportQuery(shown);
    }
    if (multiple || dirty || committing) {
      return;
    }
    const first = listOf(value)[0];
    const label = first === void 0 ? "" : selection.labelOf(first);
    if (store.get().query === label) {
      return;
    }
    if (selection.isFilling() && options().query === void 0) {
      store.set({ query: label, dirty: false });
    } else {
      setQuery(label, { reason: "imperative" });
    }
  });
  return api;
}
var comboboxApi = comboboxApiBody;
export {
  CREATE,
  comboboxApi,
  initialComboboxState,
  syncComboboxState
};
