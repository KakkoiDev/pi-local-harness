// src/components/toast/toast-api.ts
import {
  announcePending,
  runAction
} from "../../foundation/kernel/action.js";
import {
  announce,
  prepareAnnouncements
} from "../../foundation/platform/announce.js";
import { on } from "../../foundation/kernel/events.js";
import { applyAttrs } from "../../foundation/kernel/live.js";
import { trackKeyboard } from "../../foundation/platform/keyboard.js";
import { bindPersistentLayer } from "../../foundation/platform/layers.js";
import { isRTL } from "../../foundation/platform/env.js";
import {
  activeElement,
  supportsTopLayer
} from "../../foundation/platform/platform.js";
import { resetPopoverStyles } from "../../foundation/popups/popup.js";
import { animateIn, animateOut } from "../../foundation/motion/presence.js";
import { createDragSession } from "../../foundation/drag-and-drop/pointer.js";
import { trackSwipe } from "./swipe.js";
import { tabbables } from "../../foundation/focus/tabbable.js";
import { textOf } from "../../foundation/text/typeahead.js";
import { registerShortcut } from "../../foundation/shortcuts/shortcuts.js";
import {
  addToastStyles,
  focusAfterClose,
  naturalHeight,
  pressedText,
  stackLayout,
  swipeDirections,
  watchAttention,
  writeHeight
} from "./toast-dom.js";
import { createToastTimers } from "./toast-timers.js";
import {
  toast as sharedToaster,
  toasterInternals
} from "./toaster.js";
import { log } from "../../foundation/kernel/change.js";
import { inputSource } from "../../foundation/kernel/input-source.js";
import { elements } from "../../foundation/kernel/elements.js";
var findItem = (items, id) => items.find((item) => item.toast.id === id);
var isExpanded = (state) => state.alwaysExpanded || state.hovered || state.focused;
var hasToasts = (items) => items.some((item) => !item.leaving);
var sentences = (texts) => texts.reduce(
  (all, text) => all ? `${all}${/[.!?…。！？]$/u.test(all) ? " " : ". "}${text}` : text,
  ""
);
var initialToastState = (options) => ({
  items: [],
  toaster: options.toaster ?? sharedToaster,
  side: options.side ?? "bottom",
  align: options.align ?? "end",
  maxVisible: options.maxVisible ?? 3,
  alwaysExpanded: !!options.expanded,
  shortcut: options.shortcut === void 0 ? "F6" : options.shortcut,
  label: options.label,
  hovered: false,
  focused: false,
  // Pending and failed actions and close buttons, by part key.
  buttons: {}
});
var syncToastState = (options) => ({
  toaster: options.toaster ?? sharedToaster,
  side: options.side ?? "bottom",
  align: options.align ?? "end",
  maxVisible: options.maxVisible ?? 3,
  alwaysExpanded: !!options.expanded,
  shortcut: options.shortcut === void 0 ? "F6" : options.shortcut,
  label: options.label
});
function toastRegionApiBody(context) {
  const { store, options, onDestroy, element } = context;
  const drags = createDragSession(onDestroy);
  const changeSource = inputSource();
  const toaster = () => store.get().toaster;
  const internal = options();
  const timers = createToastTimers((toastId) => close(toastId, "timeout"));
  const announced = /* @__PURE__ */ new Map();
  const toAnnounce = /* @__PURE__ */ new Set();
  let announceTimer;
  let waitingSince;
  const exits = /* @__PURE__ */ new Map();
  const heights = /* @__PURE__ */ new Map();
  const held = /* @__PURE__ */ new Set();
  const buttonToasts = /* @__PURE__ */ new Map();
  let returnTarget = null;
  let enteredByShortcut = false;
  const close = (toastId, reason, event) => toasterInternals(toaster()).close(toastId, reason, event);
  const anyPending = () => {
    const { buttons } = store.get();
    for (const key in buttons) {
      if (buttons[key].pending) {
        return true;
      }
    }
    return false;
  };
  announcePending(context, anyPending);
  function refresh() {
    const { items: previous, maxVisible } = store.get();
    const queued = toaster().toasts();
    const visible = queued.slice(0, Math.max(0, maxVisible));
    const shown = new Set(visible.map((toast) => toast.id));
    const leaving = previous.filter((item) => !shown.has(item.toast.id)).map((item) => item.leaving ? item : { ...item, leaving: true });
    const items = [
      ...visible.map((toast, index) => ({ toast, index, leaving: false })),
      ...leaving
    ].sort((a, b) => b.toast.order - a.toast.order);
    store.set({ items });
    updateTimers();
    for (const toast of visible) {
      if (announced.get(toast.id) === toast.version) {
        continue;
      }
      announced.set(toast.id, toast.version);
      toAnnounce.add(toast.id);
    }
    const ids = new Set(queued.map((toast) => toast.id));
    for (const toastId of announced.keys()) {
      if (!ids.has(toastId)) {
        announced.delete(toastId);
      }
    }
    if (toAnnounce.size) {
      scheduleAnnouncement();
    }
  }
  function updateTimers() {
    const visible = store.get().items.filter((item) => !item.leaving);
    timers.update(
      visible.map(({ toast }) => ({
        id: toast.id,
        version: toast.version,
        duration: toast.duration,
        held: held.has(toast.id)
      })),
      new Set(
        toaster().toasts().map((toast) => toast.id)
      )
    );
  }
  function textFor(toast) {
    const parts = [
      element("title", toast.id),
      element("description", toast.id)
    ].filter((el) => !!el && !el.hidden);
    if (parts.length) {
      return sentences(parts.map((el) => textOf(el).trim()).filter(Boolean));
    }
    const root = element("root", toast.id);
    if (root) {
      return textOf(root).trim();
    }
    return sentences(
      [toast.title, toast.description].filter(
        (text) => typeof text === "string"
      )
    );
  }
  function scheduleAnnouncement() {
    const now = Date.now();
    waitingSince ??= now;
    clearTimeout(announceTimer);
    announceTimer = setTimeout(
      flushAnnouncements,
      Math.max(0, Math.min(100, waitingSince + 400 - now))
    );
  }
  function flushAnnouncements() {
    announceTimer = void 0;
    waitingSince = void 0;
    const texts = { polite: [], assertive: [] };
    for (const item of store.get().items) {
      if (item.leaving || !toAnnounce.has(item.toast.id)) {
        continue;
      }
      const text = textFor(item.toast);
      if (text) {
        texts[item.toast.priority].push(text);
      }
    }
    toAnnounce.clear();
    for (const priority of ["assertive", "polite"]) {
      if (texts[priority].length) {
        announce(sentences(texts[priority]), { priority });
      }
    }
  }
  function finish(toastId) {
    exits.delete(toastId);
    const { items } = store.get();
    if (items.some((item) => item.leaving && item.toast.id === toastId)) {
      store.set({
        items: items.filter(
          (item) => !(item.leaving && item.toast.id === toastId)
        )
      });
    }
    if (!findItem(store.get().items, toastId)) {
      dropButtons(toastId);
    }
  }
  function syncPresence() {
    for (const item of store.get().items) {
      const toastId = item.toast.id;
      const running = exits.get(toastId);
      if (!item.leaving) {
        if (running) {
          running();
          exits.delete(toastId);
        }
        continue;
      }
      if (running) {
        continue;
      }
      const el = element("root", toastId);
      if (!el) {
        exits.set(toastId, () => {
        });
        queueMicrotask(() => finish(toastId));
        continue;
      }
      if (el.contains(activeElement(el.ownerDocument))) {
        moveFocusFrom(el);
      }
      exits.set(
        toastId,
        animateOut(el, () => finish(toastId))
      );
    }
    layout();
  }
  function moveFocusFrom(closing) {
    const { items } = store.get();
    const open = elements(context, "root").filter(({ el, key }) => el === closing || !findItem(items, key)?.leaving).map(({ el }) => el);
    const fallback = returnTarget?.isConnected ? returnTarget : void 0;
    focusAfterClose(open, closing, fallback)?.focus({ preventScroll: true });
  }
  function layout() {
    const region = element("region");
    if (!region) {
      return;
    }
    const { items } = store.get();
    const stack = stackLayout(
      items.map((item) => ({
        id: item.toast.id,
        index: item.index,
        leaving: item.leaving
      })),
      heights
    );
    if (stack.front !== void 0) {
      writeHeight(region, "--toast-front-height", stack.front);
    }
    writeHeight(region, "--toast-stack-height", stack.total);
    region.style.setProperty("--toast-count", String(stack.layout.size));
    for (const [toastId, place] of stack.layout) {
      const el = element("root", toastId);
      if (!el) {
        continue;
      }
      el.style.setProperty("--toast-index", String(place.index));
      writeHeight(el, "--toast-offset", place.offset);
      const height = heights.get(toastId);
      if (height !== void 0) {
        writeHeight(el, "--toast-height", height);
      }
    }
  }
  function setButton(key, toastId, next) {
    const buttons = { ...store.get().buttons };
    if (next) {
      buttons[key] = next;
      buttonToasts.set(key, toastId);
    } else {
      delete buttons[key];
      buttonToasts.delete(key);
    }
    store.set({ buttons });
  }
  function dropButtons(toastId) {
    const keys = [...buttonToasts].filter(([, id]) => id === toastId).map(([key]) => key);
    if (!keys.length) {
      return;
    }
    const buttons = { ...store.get().buttons };
    for (const key of keys) {
      delete buttons[key];
      buttonToasts.delete(key);
    }
    store.set({ buttons });
  }
  function setHeld(toastId, pending) {
    if (pending) {
      held.add(toastId);
    } else {
      held.delete(toastId);
    }
    updateTimers();
  }
  function focus() {
    const region = element("region");
    if (!region) {
      return false;
    }
    const active = activeElement(region.ownerDocument);
    if (active && region.contains(active)) {
      returnFocus();
      return true;
    }
    const first = elements(context, "root").find(
      ({ key }) => !findItem(store.get().items, key)?.leaving
    );
    if (!first) {
      return false;
    }
    returnTarget = active;
    enteredByShortcut = true;
    first.el.focus({ preventScroll: true });
    return true;
  }
  function returnFocus() {
    enteredByShortcut = false;
    if (returnTarget?.isConnected) {
      returnTarget.focus({ preventScroll: true });
    }
  }
  const pause = (reason) => timers.pause(reason);
  const resume = (reason) => timers.resume(reason);
  function bindRegion(el) {
    const doc = el.ownerDocument;
    resetPopoverStyles(doc, ['[data-slot="toast-region"]']);
    prepareAnnouncements(doc);
    addToastStyles(doc);
    const show = () => {
      if (!el.isConnected) {
        return requestAnimationFrame(show);
      }
      try {
        el.showPopover();
      } catch {
      }
    };
    if (supportsTopLayer()) {
      el.setAttribute("popover", "manual");
      show();
    }
    const cleanups = [
      connect(),
      bindPersistentLayer(el),
      trackKeyboard(el),
      // The user's attention: each kind pauses the timers on its own.
      watchAttention(el, {
        hover: (hovered) => {
          store.set({ hovered });
          if (hovered) {
            pause("item-hover");
          } else {
            resume("item-hover");
          }
        },
        focus: (focused, from) => {
          if (focused && !store.get().focused && from) {
            returnTarget = from;
          }
          if (!focused) {
            enteredByShortcut = false;
          }
          store.set({ focused });
          if (focused) {
            pause("focus-in");
          } else {
            resume("focus-in");
          }
        },
        away: (reason, away) => away ? pause(reason) : resume(reason)
      })
    ];
    let shortcut = null;
    let unregister = () => {
    };
    const syncShortcut = () => {
      const next = store.get().shortcut || null;
      if (next === shortcut) {
        return;
      }
      unregister();
      shortcut = next;
      unregister = next ? registerShortcut(next, () => focus(), {
        layer: el,
        // A function key, like F6, types nothing, so it works from text fields too.
        allowInInput: /^F\d+$/i.test(next) || "modifier",
        when: () => hasToasts(store.get().items),
        description: "Move focus to notifications"
      }) : () => {
      };
    };
    syncShortcut();
    cleanups.push(store.subscribe(syncShortcut), () => unregister());
    layout();
    return () => {
      cleanups.forEach((cleanup) => cleanup());
      for (const reason of [
        "item-hover",
        "focus-in",
        "window-blur",
        "page-hide"
      ]) {
        resume(reason);
      }
      store.set({ hovered: false, focused: false });
    };
  }
  function regionKeydown(event, region) {
    if (event.key !== "Tab" || !enteredByShortcut) {
      return;
    }
    const stops = tabbables(region);
    const edge = event.shiftKey ? stops[0] : stops.at(-1);
    if (event.target !== edge || !returnTarget?.isConnected) {
      return;
    }
    event.preventDefault();
    returnFocus();
  }
  function label(toastId) {
    const root = element("root", toastId);
    if (!root) {
      return;
    }
    const shown = (slot) => {
      const el = element(slot, toastId);
      return el && !el.hidden ? el.id : void 0;
    };
    applyAttrs(
      root,
      {
        "aria-labelledby": shown("title"),
        "aria-describedby": shown("description")
      },
      "toast-labels"
    );
  }
  function bindToast(el, toastId) {
    const item = findItem(store.get().items, toastId);
    const cleanups = [item?.leaving ? () => {
    } : animateIn(el)];
    label(toastId);
    let bound = true;
    let box;
    let waiting = false;
    const measure = () => {
      const current = findItem(store.get().items, toastId);
      if (!bound || waiting || !current || current.leaving || !el.isConnected) {
        return;
      }
      const resizing = el.getAnimations().filter(
        (animation) => "transitionProperty" in animation && animation.transitionProperty === "height"
      );
      if (resizing.length) {
        waiting = true;
        Promise.allSettled(
          resizing.map((animation) => animation.finished)
        ).then(() => {
          waiting = false;
          measure();
        });
        return;
      }
      const height = naturalHeight(el);
      if (heights.get(toastId) === height) {
        return;
      }
      heights.set(toastId, height);
      layout();
    };
    const resizes = typeof ResizeObserver === "undefined" ? void 0 : new ResizeObserver((entries) => {
      let changed = false;
      for (const entry of entries) {
        if (entry.target !== el) {
          changed = true;
        } else {
          const border = entry.borderBoxSize?.[0];
          const next = `${border?.inlineSize} ${(border?.blockSize ?? 0) - (entry.contentBoxSize?.[0]?.blockSize ?? 0)}`;
          if (next !== box) {
            changed = true;
          }
          box = next;
        }
      }
      if (changed) {
        measure();
      }
    });
    const observeChildren = () => {
      for (const child of el.children) {
        resizes?.observe(child, { box: "border-box" });
      }
    };
    const mutations = new MutationObserver((records) => {
      if (!records.some(
        (record) => record.type !== "attributes" || record.target === el
      )) {
        return;
      }
      observeChildren();
      measure();
    });
    resizes?.observe(el);
    observeChildren();
    mutations.observe(el, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: ["class"]
    });
    measure();
    cleanups.push(
      () => {
        bound = false;
        resizes?.disconnect();
        mutations.disconnect();
      },
      on(el, "pointerdown", (event) => startSwipe(el, toastId, event))
    );
    layout();
    return () => cleanups.forEach((cleanup) => cleanup());
  }
  function startSwipe(el, toastId, down) {
    const toast = findItem(store.get().items, toastId)?.toast;
    if (!drags.accepts(down) || !toast || toast.dismissible === false) {
      return;
    }
    const target = down.target;
    if (target?.closest(
      "input, textarea, select, [contenteditable]:not([contenteditable='false'])"
    )) {
      return;
    }
    const { side, align } = store.get();
    const directions = swipeDirections(side, align, isRTL(el));
    if (down.pointerType === "mouse" && pressedText(down)) {
      return;
    }
    trackSwipe(drags, el, down, directions, {
      onStart: () => {
        el.ownerDocument.getSelection()?.removeAllRanges();
        el.setAttribute("data-swiping", "");
        pause("swipe");
      },
      onMove: ({ x, y }) => {
        el.style.setProperty("--toast-swipe-x", `${x}px`);
        el.style.setProperty("--toast-swipe-y", `${y}px`);
      },
      onEnd: (direction, event) => {
        el.removeAttribute("data-swiping");
        resume("swipe");
        if (direction && close(toastId, "swipe", event)) {
          el.setAttribute("data-swipe-direction", direction);
          return;
        }
        el.style.removeProperty("--toast-swipe-x");
        el.style.removeProperty("--toast-swipe-y");
      }
    });
  }
  function press(key, toastId, handler, dismiss, reason, event) {
    if (store.get().buttons[key]?.pending) {
      return;
    }
    const source = changeSource(reason, event);
    runAction((details) => handler?.(event, details), source, {
      pending: (pending) => {
        setButton(key, toastId, { pending });
        setHeld(toastId, pending);
        log(context, "pending", pending, { reason, source });
      },
      done: () => {
        if (store.get().buttons[key]) {
          setButton(key, toastId, void 0);
        }
        if (dismiss) {
          close(toastId, reason, event);
        }
      },
      failed: (error) => {
        setButton(key, toastId, { pending: false, error });
        log(context, "error", error, { reason, source });
      }
    });
  }
  let connections = 0;
  let disconnect = () => {
  };
  timers.pause("detached");
  function follow(followed) {
    const unsubscribe = followed.subscribe(refresh);
    const release = toasterInternals(followed).attachRegion(
      internal.placed ?? true
    );
    return () => {
      unsubscribe();
      release();
    };
  }
  function connect() {
    if (connections++ === 0) {
      let followed = toaster();
      let unfollow = follow(followed);
      let maxVisible = store.get().maxVisible;
      const offStore = store.subscribe(() => {
        const { maxVisible: nextMax, toaster: next } = store.get();
        if (next !== followed || nextMax !== maxVisible) {
          if (next !== followed) {
            unfollow();
            unfollow = follow(followed = next);
          }
          maxVisible = nextMax;
          refresh();
        }
        syncPresence();
      });
      disconnect = () => {
        unfollow();
        offStore();
      };
      refresh();
      resume("detached");
    }
    let connected = true;
    return () => {
      if (!connected) {
        return;
      }
      connected = false;
      if (--connections > 0) {
        return;
      }
      disconnect();
      pause("detached");
    };
  }
  onDestroy(() => {
    disconnect();
    timers.destroy();
    clearTimeout(announceTimer);
    exits.forEach((stop) => stop());
  });
  return {
    /** Moves focus to the newest toast, or back where it was when focus is already in the region. Returns whether it moved. */
    focus,
    /** Pauses every timer in the region for a reason, until `resume(reason)`. Other reasons keep their own hold. */
    pause,
    /** Clears one pause reason. Timers run again once no reason is left. */
    resume,
    internal: {
      bindRegion,
      bindToast,
      regionKeydown,
      label,
      press,
      close,
      toaster,
      // Follows the toaster while the region is on the page. Headless tests call it without an element.
      connect
    }
  };
}
var toastRegionApi = toastRegionApiBody;
export {
  findItem,
  hasToasts,
  initialToastState,
  isExpanded,
  syncToastState,
  toastRegionApi
};
