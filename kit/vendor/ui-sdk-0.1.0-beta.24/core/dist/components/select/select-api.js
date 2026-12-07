// src/components/select/select-api.ts
import { afterBind } from "../../foundation/kernel/after-bind.js";
import "../../foundation/lists/async-options.js";
import {
  composingInput,
  endComposition
} from "../../foundation/lists/composition.js";
import { modalityOf, trackModality } from "../../foundation/kernel/modality.js";
import {
  deriveOpen,
  openerOf
} from "../../foundation/popups/popup.js";
import {
  createPopup
} from "../../foundation/popups/create-popup.js";
import { selectPreset } from "../../foundation/popups/popup-presets.js";
import { dispatchChange, formInternals } from "../../foundation/forms/form.js";
import {
  createFilteredListbox,
  itemKey,
  revealInList
} from "../../foundation/lists/listbox.js";
import { isDisabled } from "../../foundation/lists/listbox-parts.js";
import {
  keepListing,
  noListing
} from "../../foundation/lists/listbox-listing.js";
import {
  announceResults,
  createLoadMore,
  matchMode,
  opensIntoList
} from "../../foundation/lists/listbox-search.js";
import { isSelectAll, optionId } from "../../foundation/lists/listbox-keys.js";
import { createSelectKeyboard } from "./select-keyboard.js";
import "../../foundation/lists/item-icon.js";
import { createValueSelection } from "../../foundation/lists/listbox-value.js";
import { createChange } from "../../foundation/kernel/input-source.js";
import { elements } from "../../foundation/kernel/elements.js";
import { keepsValueOnReset } from "../../foundation/forms/value.js";
var virtual = (state) => (state.searchable || state.virtualFocus) && !state.focusInList;
function initialSelectState(options) {
  const empty = () => options.multiple ? [] : null;
  return {
    open: options.defaultOpen ?? false,
    mounted: options.open ?? options.defaultOpen ?? false,
    payload: void 0,
    titled: false,
    described: false,
    modal: false,
    value: options.value !== void 0 ? options.value : options.defaultValue ?? empty(),
    initial: options.defaultValue ?? empty(),
    highlighted: null,
    trigger: null,
    prepared: false,
    listed: false,
    labeled: null,
    multiple: !!options.multiple,
    disabled: !!options.disabled,
    readOnly: !!options.readOnly,
    required: !!options.required,
    name: options.name,
    form: options.form,
    autoComplete: options.autoComplete,
    formDisabled: false,
    placeholder: options.placeholder,
    items: options.items,
    labels: 0,
    icons: 0,
    pageLocale: null,
    query: options.query ?? options.defaultQuery ?? "",
    composingFrom: null,
    searchable: false,
    focusInList: false,
    virtualFocus: !!options.virtualFocus,
    status: options.status ?? "idle",
    mounts: 0,
    settled: false,
    presentation: "popover",
    groupLabels: [],
    listing: noListing
  };
}
function syncSelectState(options) {
  return {
    multiple: !!options.multiple,
    disabled: !!options.disabled,
    readOnly: !!options.readOnly,
    required: !!options.required,
    virtualFocus: !!options.virtualFocus,
    name: options.name,
    form: options.form,
    autoComplete: options.autoComplete,
    placeholder: options.placeholder,
    items: options.items,
    status: options.status ?? "idle",
    // Like a native select's default, changing it changes what a reset returns to.
    ...options.defaultValue === void 0 ? {} : { initial: options.defaultValue },
    ...options.open === void 0 ? {} : { open: options.open },
    ...options.value === void 0 ? {} : { value: options.value },
    ...options.query === void 0 ? {} : { query: options.query }
  };
}
function selectApiBody(context) {
  const { id, store, options, element } = context;
  deriveOpen(
    context,
    ["highlighted", "prepared"],
    (open) => open ? void 0 : { highlighted: null, prepared: true }
  );
  const change = createChange(context);
  let pendingFocus = "selected";
  let alignOffset;
  let openedBy = "imperative";
  let mountsQueued = false;
  const toKey = (value) => itemKey(value, options().itemToValue);
  const triggerElement = () => element("trigger");
  const focusTrigger = (options2) => triggerElement()?.focus(options2);
  const contentElement = () => popup.element() ?? element("content");
  const searchElement = () => element("input");
  const searching = () => virtual(store.get());
  const filterQuery = () => {
    const { searchable, mounted, query, composingFrom } = store.get();
    return searchable && mounted ? composingFrom ?? query : "";
  };
  const loadMore = createLoadMore({
    count: () => listbox.count(),
    status: () => store.get().status,
    onLoadMore: () => options().onLoadMore
  });
  let pointerX = NaN;
  let pointerY = NaN;
  const listbox = createFilteredListbox({
    store,
    focus: () => searching() ? "virtual" : "real",
    items: () => store.get().items,
    emptyItems: () => options().emptyItems,
    // Typing on the closed trigger searches every item, so they show only while searching.
    showEmpty: () => store.get().searchable && store.get().mounted && !(store.get().composingFrom ?? store.get().query).trim(),
    toKey,
    filter: () => store.get().searchable ? options().filter ?? "contains" : void 0,
    rank: () => typeof options().filter === "function",
    query: filterQuery,
    loop: () => options().loop ?? true,
    skipDisabled: true,
    active: () => store.get().open,
    onHighlight: (key, index, event) => options().onHighlight?.(
      key === null || isSelectAll(key) ? null : listbox.valueOf(key) ?? null,
      {
        index,
        event
      }
    ),
    onLastReached: loadMore.reached,
    container: () => element("list") ?? contentElement(),
    scrollRoot: contentElement,
    // Parts that depend on the list, like the empty message and groups, update once per batch of items mounting.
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
    entry: (key, value) => selection.isSelected(key, value) ? "s" : "",
    selectedKeys: () => options().isItemEqualToValue ? void 0 : selection.keys(),
    inputs: () => [store.get().value]
  });
  const hooks = {};
  const kit = createPopup(context, {
    preset: selectPreset,
    rules: () => ({
      dismiss(reason, { event, focus }) {
        if (reason === "focus-out") {
          triggerElement()?.focus({ preventScroll: true });
          return hide({ reason, event, focus: false });
        }
        hide({ reason, event, focus });
      },
      onOpenChange(open) {
        if (open) {
          return;
        }
        alignOffset = void 0;
        listbox.resetTyping();
        store.set({ highlighted: null });
      },
      onOpenChangeComplete(open, closed) {
        if (!closed) {
          return;
        }
        store.set({ focusInList: false });
        if (store.get().query) {
          setQuery("", closed.reason);
        }
      },
      onShow() {
        if (store.get().presentation === "sheet") {
          queueMicrotask(revealSelected);
        }
        const el = element("content");
        if (el) {
          return trackModality(
            el,
            modalityOf(openedBy),
            () => store.get().virtualFocus ? [triggerElement()] : []
          );
        }
      },
      open(request, open) {
        const { event, by } = request;
        if (isDisabled(store.get())) {
          return;
        }
        pendingFocus = request.focus ?? "selected";
        const intoList = opensIntoList(event);
        store.set({ focusInList: intoList });
        openedBy = intoList ? "keyboard" : by ?? openerOf(event);
        open(openedBy);
      }
    })
  });
  const { control, popup } = kit.internal;
  const presentation = kit.internal.presentation;
  const { show, hide } = control;
  function revealSelected() {
    const selected = listbox.entries().find((entry) => selection.isSelected(entry.key, entry.value));
    const el = selected && listbox.element(selected.key);
    if (el) {
      revealInList(el, contentElement());
    }
  }
  function initialFocus() {
    const list = listbox.entries().filter((entry) => !entry.pinned && !listbox.disabled(entry));
    const selected = list.find(
      (entry) => selection.isSelected(entry.key, entry.value)
    );
    const target = pendingFocus === "last" ? list.at(-1) : pendingFocus === "first" ? list[0] : selected ?? list[0];
    pendingFocus = "selected";
    if (target) {
      listbox.highlight(target.key, { focus: false });
    }
    if (searching()) {
      return searchElement() ?? (store.get().virtualFocus ? triggerElement() : void 0) ?? contentElement();
    }
    if (!target) {
      return contentElement();
    }
    return listbox.element(target.key) ?? contentElement();
  }
  function setQuery(query, reason, event, composing = false) {
    if (!change("query", query, { reason, event, composing })) {
      return false;
    }
    highlightFirst(event);
    return true;
  }
  function highlightFirst(event) {
    if (!store.get().open) {
      return;
    }
    const first = listbox.firstEnabled() ?? null;
    settling = true;
    try {
      if (store.get().highlighted !== first) {
        listbox.highlight(first, { focus: false, event });
      }
    } finally {
      settling = false;
    }
    placed = first;
  }
  let placed;
  let settling = false;
  let highlighted = store.get().highlighted;
  let listed = { items: store.get().items, mounts: store.get().mounts };
  store.subscribe(() => {
    const state = store.get();
    if (!state.open || state.highlighted !== highlighted && state.highlighted && !settling) {
      placed = void 0;
    }
    highlighted = state.highlighted;
    if (state.items === listed.items && state.mounts === listed.mounts) {
      return;
    }
    listed = { items: state.items, mounts: state.mounts };
    queueMicrotask(() => {
      const { open, searchable, highlighted: highlighted2 } = store.get();
      if (!open || !searchable) {
        return;
      }
      const kept = highlighted2 !== null && listbox.entries().some((entry) => entry.key === highlighted2);
      if (highlighted2 === null ? placed !== void 0 : !kept || highlighted2 === placed) {
        highlightFirst();
      }
    });
  });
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
  function choose(key, event) {
    const state = store.get();
    if (isSelectAll(key)) {
      if (!isDisabled(state) && !state.readOnly) {
        hooks.choose?.(key, event);
      }
      return;
    }
    const entry = listbox.find(key);
    if (!entry || listbox.disabled(entry) || isDisabled(state) || state.readOnly) {
      return;
    }
    listbox.remember(key, entry.label, entry.value);
    if (state.multiple) {
      setValue(selection.toggled(key, entry.value), {
        reason: "item-press",
        event
      });
      return;
    }
    setValue(entry.value, { reason: "item-press", event });
    hide({ reason: "item-press", event });
  }
  function prepare() {
    if (!store.get().prepared) {
      store.set({ prepared: true });
    }
  }
  const keyboard = createSelectKeyboard({
    store,
    listbox,
    selection,
    show,
    hide,
    choose,
    setValue,
    prepare,
    searchElement,
    popupKeyDown: (event) => popup.keydown(event)
  });
  announceResults({
    store,
    query: filterQuery,
    count: () => listbox.count(),
    loading: () => store.get().status === "loading",
    shown: () => store.get().open && store.get().searchable,
    silent: () => elements(context, "status").length > 0,
    empty: () => elements(context, "empty").length > 0,
    announcement: () => options().announcement
  });
  function alignedAnchor(content) {
    const trigger = triggerElement();
    if (!trigger || popup.opener() === "touch") {
      return null;
    }
    const selected = listbox.entries().find((entry) => selection.isSelected(entry.key, entry.value));
    const item = selected && listbox.element(selected.key);
    if (!item) {
      return null;
    }
    const triggerRect = trigger.getBoundingClientRect();
    const contentRect = content.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    alignOffset ??= itemRect.top - contentRect.top + itemRect.height / 2;
    const top = triggerRect.top + triggerRect.height / 2 - alignOffset;
    const view = content.ownerDocument.documentElement;
    if (top < 8 || top + contentRect.height > view.clientHeight - 8) {
      return null;
    }
    return {
      getBoundingClientRect: () => ({
        x: triggerRect.x,
        y: top,
        width: triggerRect.width,
        height: 0
      })
    };
  }
  const hasValueIcon = () => context.props("value-icon") !== void 0;
  const needsList = () => store.get().items || options().itemToLabel ? hasValueIcon() && selection.keys().length > 0 : selection.needsItems(hasValueIcon());
  let previousValue = store.get().value;
  store.subscribe(() => {
    const { value, prepared } = store.get();
    if (value === previousValue) {
      return;
    }
    previousValue = value;
    if (!prepared && needsList()) {
      store.set({ prepared: true });
    }
  });
  const api = {
    id,
    ...kit,
    getValue: () => store.get().value,
    setValue: (value, { reason, event } = {}) => setValue(value, { reason, event }),
    clear: ({
      reason,
      event
    } = {}) => setValue(selection.empty(), { reason, event }),
    getQuery: () => store.get().query,
    setQuery: (query, {
      reason = "imperative",
      event
    } = {}) => setQuery(query, reason, event),
    focus: () => focusTrigger(),
    // Internal. Used by slots and adapters.
    internal: {
      focusTrigger,
      options,
      listbox,
      selection,
      hooks,
      store,
      // The icons of items, once an item icon part registers them.
      get icons() {
        return hooks.icons;
      },
      changeValue: setValue,
      popup,
      presentation,
      show,
      hide,
      choose,
      // Whether a value icon rendered, which copies the selected item's icon.
      hasValueIcon,
      needsList,
      prepare,
      initialFocus,
      loadMore,
      searchElement,
      filterQuery,
      matchQuery: filterQuery,
      matchMode: () => matchMode(options().filter ?? "contains"),
      typed: (event) => setQuery(
        event.target.value,
        "input-change",
        event,
        composingInput(store, event, filterQuery)
      ),
      onCompositionEnd: (event) => {
        const text = event.target.value;
        if (text === store.get().query) {
          endComposition(context, store, "query", text, event);
          highlightFirst(event);
        } else {
          setQuery(text, "input-change", event);
        }
      },
      // The pointer highlights what it moves onto, focusing it unless focus stays in the search field.
      hover(key, event) {
        const { open, highlighted: highlighted2 } = store.get();
        if (event.pointerType === "touch") {
          return;
        }
        const moved = pointerX !== event.clientX || pointerY !== event.clientY;
        pointerX = event.clientX;
        pointerY = event.clientY;
        if (!open || listbox.isItemDisabled(key) || !moved && highlighted2 !== null) {
          return;
        }
        const el = listbox.element(key);
        const focused = searching() || el?.ownerDocument.activeElement === el;
        if (highlighted2 !== key || !focused) {
          listbox.highlight(key, { event });
        }
      },
      // Whether no item matches. Composed items register once the content binds.
      isEmpty: (state) => (!!state.items || state.settled) && listbox.count() === 0,
      itemCount: () => listbox.count(),
      // The id aria-activedescendant points at while focus stays in the search field or on the trigger.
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
      alignedAnchor,
      triggerElement,
      controlElement: triggerElement,
      formElement,
      onContentKeyDown: keyboard.onContentKeyDown,
      onTriggerKeyDown: keyboard.onTriggerKeyDown,
      pointerPress: keyboard.pointerPress,
      consumePressClick: keyboard.consumePressClick,
      keyOf: toKey,
      isSelected: selection.isSelected,
      labels: selection.labels,
      queueLabels: selection.queueLabels,
      // Before the items mount, like on the server, the adapter finds the value's labels among its children.
      learnLabels: selection.learn,
      serialized: selection.keys,
      arrowElement: () => element("arrow"),
      scrollElement: () => element("list") ?? contentElement(),
      // The props an item last rendered with, read live by its registration.
      itemProps: (key) => context.props("item", key),
      contentProps: (key) => kit.internal.contentProps(key),
      // Web components read `default-value` as keys when items come later. Once
      // they arrive, a value that still names them takes their values, with no
      // change: it's still the default.
      adoptValue: (value) => store.set({ value }),
      reset() {
        if (keepsValueOnReset(options().value, options().defaultValue)) {
          return;
        }
        setValue(store.get().initial, { reason: "reset" });
      },
      setFormDisabled(formDisabled) {
        store.set({ formDisabled });
      },
      // Picks the item a browser's autofill wrote, by its value or its label.
      autofill(text) {
        const lower = text.toLowerCase();
        const entry = listbox.entries().find(
          (entry2) => entry2.key.toLowerCase() === lower || entry2.label.toLowerCase() === lower
        );
        if (entry && !store.get().multiple) {
          setValue(entry.value, { reason: "item-press" });
        }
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
  return api;
}
var selectApi = selectApiBody;
export {
  initialSelectState,
  selectApi,
  syncSelectState,
  virtual
};
