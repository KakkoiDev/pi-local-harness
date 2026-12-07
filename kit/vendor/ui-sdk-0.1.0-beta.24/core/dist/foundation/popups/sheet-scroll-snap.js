// src/foundation/popups/sheet-scroll-snap.ts
import {
  initialState,
  next
} from "../motion/machine.js";
import { nearestIndex } from "../motion/projection.js";
import { settleTime, solveSpring, springLinearEasing } from "../motion/spring.js";
import { on } from "../kernel/events.js";
import { isIOS } from "../platform/env.js";
import { setStyle } from "../platform/style.js";
import {
  afterFirstFrame,
  openHold,
  sampleTranslate,
  setStyles,
  toolbarBleed
} from "./sheet-driver.js";
import { supportsLinear } from "./sheet-effects.js";
var restTimeout = 120;
var overscrollRoom = 24;
var closedSlack = 2;
function createScrollSnapDriver(options) {
  const { sheet, host } = options;
  const doc = sheet.ownerDocument;
  const view = doc.defaultView ?? window;
  let state = initialState(0, -1);
  let extentAtTop = 0;
  let markers = [];
  let flip = null;
  let touching = false;
  let restMissed = false;
  let dragging = false;
  let closing = null;
  let stopScroll;
  let restTimer = 0;
  let frame = 0;
  let targetId = null;
  const scrollAreas = /* @__PURE__ */ new Map();
  const restoreChaining = /* @__PURE__ */ new Map();
  let caught = null;
  const restoreHost = setStyles(host, {
    inset: `0 0 calc(var(--keyboard-inset, 0px) - ${toolbarBleed}px) 0`,
    display: "block",
    "overflow-y": "scroll",
    "overflow-x": "hidden",
    "scroll-snap-type": "y mandatory",
    "scrollbar-width": "none",
    "overscroll-behavior": "contain",
    "pointer-events": "auto"
  });
  const restoreSheet = setStyles(sheet, {
    position: "absolute",
    left: "0",
    right: "0"
  });
  const supportsScrollEnd = "onscrollend" in host;
  const Timeline = view.ScrollTimeline;
  const offs = [
    on(host, "scroll", onScroll, { passive: true }),
    ...supportsScrollEnd ? [on(host, "scrollend", onRest)] : [],
    on(
      host,
      "touchstart",
      () => {
        touching = true;
        restMissed = false;
        if (flip && !closing) {
          catchFlip();
        }
      },
      { passive: true }
    ),
    on(host, "touchend", onTouchEnd, { passive: true }),
    on(host, "touchcancel", onTouchEnd, { passive: true })
  ];
  const hiddenBelow = isIOS() ? 1 : toolbarBleed + 1;
  const visibility = new IntersectionObserver(onVisibility, {
    root: host,
    rootMargin: `0px 0px -${hiddenBelow}px 0px`,
    threshold: 0
  });
  visibility.observe(sheet);
  const container = () => options.config().dimension;
  const largestExtent = () => options.config().snapPoints.at(-1)?.extent ?? 0;
  const maxScroll = () => largestExtent() + overscrollRoom - extentAtTop;
  const scrollExtent = () => Math.min(host.scrollTop + extentAtTop, largestExtent());
  function layout() {
    const config = options.config();
    extentAtTop = config.dismissible ? -toolbarBleed : config.snapPoints[0].extent;
    sheet.style.top = `${container() - extentAtTop}px`;
    for (const marker2 of markers) {
      marker2.remove();
    }
    const extents = config.snapPoints.map((point) => point.extent);
    const targets = config.dismissible ? [extentAtTop, ...extents] : extents;
    markers = targets.map((extent) => marker(extent - extentAtTop, "start"));
    markers.push(marker(maxScroll() + host.clientHeight - 1, "none"));
    host.append(...markers);
    for (const area of scrollAreas.keys()) {
      if (!sheet.contains(area)) {
        scrollAreas.delete(area);
        restoreChaining.delete(area);
      }
    }
    for (const area of findScrollAreas(sheet)) {
      if (!scrollAreas.has(area)) {
        scrollAreas.set(area, [
          area.style.getPropertyValue("overflow-y"),
          area.style.getPropertyPriority("overflow-y")
        ]);
      }
      if (!restoreChaining.has(area) && !inNestedLayer(area, sheet)) {
        restoreChaining.set(area, setStyle(area, "overscroll-behavior", "auto"));
      }
    }
  }
  function marker(top, align) {
    const el = doc.createElement("div");
    el.setAttribute("aria-hidden", "true");
    el.style.cssText = `position:absolute;left:0;width:1px;height:1px;top:${top}px;scroll-snap-align:${align};pointer-events:none`;
    return el;
  }
  function onScroll() {
    if (flip || closing) {
      return;
    }
    if (caught && touching && Math.abs(host.scrollTop - caught.offsetTop) > 1) {
      releaseCatch();
    }
    if (touching && !dragging) {
      setDragging(true);
    }
    if (!Timeline) {
      frame ||= view.requestAnimationFrame(followScroll);
    }
    view.clearTimeout(restTimer);
    if (!supportsScrollEnd && !touching) {
      restTimer = view.setTimeout(onRest, restTimeout);
    }
  }
  function followScroll() {
    frame = 0;
    options.onFrame(scrollExtent());
  }
  function onTouchEnd() {
    touching = false;
    setDragging(false);
    if (caught) {
      releaseCatch();
      const points = options.config().snapPoints;
      const index = nearestIndex(
        points.map((point) => point.extent),
        scrollExtent()
      );
      return moveTo(points[index].id, "swipe");
    }
    if (!options.config().dismissible && host.scrollTop < -2) {
      options.onDismissAttempt();
    }
    if (restMissed || !supportsScrollEnd) {
      restTimer = view.setTimeout(onRest, restTimeout);
    }
    restMissed = false;
  }
  function setDragging(value) {
    if (dragging === value) {
      return;
    }
    dragging = value;
    options.onDragChange(value);
  }
  function onRest() {
    if (touching) {
      restMissed = true;
      return;
    }
    if (flip || closing) {
      return;
    }
    const config = options.config();
    if (config.dismissible && targetId !== null && host.scrollTop + extentAtTop <= closedSlack - toolbarBleed) {
      return dismiss();
    }
    const result = next(state, { type: "rest", extent: scrollExtent() }, config);
    state = result.state;
    for (const effect of result.effects) {
      if (effect.type === "snap") {
        targetId = effect.id;
        options.onSnap(effect.id, effect.reason);
      }
    }
    if (state.restingIndex >= 0) {
      settle(config.snapPoints[state.restingIndex].id);
    }
  }
  function onVisibility(entries) {
    const entry = entries[entries.length - 1];
    if (entry.isIntersecting || flip || closing || targetId === null || !options.config().dismissible) {
      return;
    }
    dismiss();
  }
  function dismiss() {
    closing = "swipe";
    targetId = null;
    options.onDismiss();
  }
  function catchFlip() {
    if (!flip) {
      return;
    }
    const scroll = Math.max(
      0,
      flip.extentAt(performance.now() - flip.startTime) - extentAtTop
    );
    stopFlip();
    caught = marker(scroll, "start");
    host.append(caught);
    host.scrollTop = scroll;
    followScroll();
    trackScroll();
  }
  function releaseCatch() {
    caught?.remove();
    caught = null;
  }
  function animateTo(target, from, startTime, onFinish) {
    stopFlip();
    const physics = options.config().physics;
    const solver = solveSpring(
      physics.response,
      physics.dampingRatio,
      from - target,
      0
    );
    const duration = Math.max(1, settleTime(solver));
    const scrolled = Math.max(extentAtTop, target);
    host.scrollTop = scrolled - extentAtTop;
    const extentAt = (elapsed) => target + solver.position(Math.max(0, elapsed));
    const still = Math.abs(target - from) < 0.5;
    const sampled = !still && !supportsLinear();
    const animation = sheet.animate(
      {
        translate: sampled ? sampleTranslate(
          { duration, extentAt },
          (extent) => `0 ${scrolled - extent}px`
        ) : [`0 ${scrolled - from}px`, `0 ${scrolled - target}px`]
      },
      {
        duration,
        easing: still || sampled ? "linear" : springLinearEasing(solver, from, target, duration),
        fill: "both"
      }
    );
    animation.startTime = startTime;
    flip = { animation, to: target, extentAt, startTime };
    options.onMotion({ type: "settle", extentAt, startTime, duration });
    animation.onfinish = () => {
      if (flip?.animation !== animation) {
        return;
      }
      flip = null;
      onFinish();
      animation.cancel();
      if (isIOS()) {
        const { minHeight } = sheet.style;
        sheet.style.minHeight = `${sheet.offsetHeight + 1}px`;
        void host.scrollHeight;
        sheet.style.minHeight = minHeight;
      }
    };
  }
  function stopFlip() {
    flip?.animation.cancel();
    flip = null;
  }
  function settle(id) {
    const config = options.config();
    const index = config.snapPoints.findIndex((point) => point.id === id);
    state = initialState(config.snapPoints[index].extent, index);
    targetId = id;
    host.style.pointerEvents = options.isInteractive(id) ? "none" : "auto";
    const atLargest = index === config.snapPoints.length - 1;
    for (const [area, [value, priority]] of scrollAreas) {
      if (atLargest) {
        area.style.setProperty("overflow-y", value, priority);
      } else {
        area.style.overflowY = "hidden";
      }
    }
    options.onRest(id);
    trackScroll();
  }
  function trackScroll() {
    if (!Timeline) {
      return;
    }
    const max = maxScroll();
    const timeline = new Timeline({ source: host, axis: "block" });
    options.onMotion({
      type: "timeline",
      timeline,
      extentAt: (progress) => Math.min(largestExtent(), progress * max + extentAtTop)
    });
  }
  function moveTo(id, reason) {
    const point = options.config().snapPoints.find((entry) => entry.id === id);
    if (!point || closing === "close") {
      return;
    }
    closing = null;
    if (id !== targetId) {
      targetId = id;
      options.onSnap(id, reason);
    }
    const from = flip ? flip.extentAt(performance.now() - flip.startTime) : scrollExtent();
    animateTo(point.extent, from, performance.now(), () => settle(id));
  }
  return {
    open(id, animate) {
      closing = null;
      stopScroll?.();
      targetId = id;
      layout();
      const point = options.config().snapPoints.find((entry) => entry.id === id);
      if (!point) {
        return;
      }
      if (!animate) {
        host.scrollTop = point.extent - extentAtTop;
        return settle(id);
      }
      animateTo(
        point.extent,
        -toolbarBleed,
        performance.now() + openHold,
        () => settle(id)
      );
      const opening = flip;
      afterFirstFrame(view, (frameTime) => {
        if (!opening || flip !== opening) {
          return;
        }
        opening.animation.startTime = frameTime;
        opening.startTime = frameTime;
        options.onMotionStart(frameTime);
      });
    },
    close() {
      const wasClosing = closing;
      closing = "close";
      if (wasClosing) {
        return;
      }
      targetId = null;
      stopScroll = setStyle(host, "overflow-y", "hidden");
      const from = flip ? flip.extentAt(performance.now() - flip.startTime) : scrollExtent();
      animateTo(
        -toolbarBleed,
        from,
        performance.now(),
        () => options.onRest(null)
      );
    },
    snapTo: moveTo,
    nudge() {
      if (closing || options.reducedMotion() || targetId === null) {
        return;
      }
      const point = options.config().snapPoints.find((entry) => entry.id === targetId);
      if (point) {
        animateTo(
          point.extent,
          point.extent - 20,
          performance.now(),
          () => settle(point.id)
        );
      }
    },
    relayout(_immediate, fallback) {
      if (closing || touching) {
        return;
      }
      const points = options.config().snapPoints;
      const kept = points.findIndex((point2) => point2.id === targetId);
      const wanted = points.findIndex((point2) => point2.id === fallback);
      const index = kept >= 0 ? kept : wanted >= 0 ? wanted : nearestIndex(
        points.map((point2) => point2.extent),
        scrollExtent()
      );
      const top = extentAtTop;
      layout();
      const point = points[index];
      if (point.id !== targetId) {
        targetId = point.id;
        options.onSnap(point.id, "content-resize");
      }
      if (flip) {
        const moving = flip;
        const now = performance.now();
        if (moving.to !== point.extent || extentAtTop !== top) {
          animateTo(
            point.extent,
            moving.extentAt(now - moving.startTime),
            Math.max(now, moving.startTime),
            () => settle(point.id)
          );
          flip = Object.assign(moving, flip);
        }
        return;
      }
      host.scrollTop = point.extent - extentAtTop;
      settle(point.id);
    },
    target: () => closing ? null : targetId,
    isMoving: () => !!flip || dragging,
    destroy() {
      stopFlip();
      releaseCatch();
      view.clearTimeout(restTimer);
      if (frame) {
        view.cancelAnimationFrame(frame);
      }
      visibility.disconnect();
      offs.forEach((off) => off());
      for (const marker2 of markers) {
        marker2.remove();
      }
      for (const [area, [value, priority]] of scrollAreas) {
        area.style.setProperty("overflow-y", value, priority);
      }
      restoreChaining.forEach((restore) => restore());
      if (dragging) {
        options.onDragChange(false);
      }
      sheet.style.removeProperty("top");
      stopScroll?.();
      restoreSheet();
      restoreHost();
    }
  };
}
function inNestedLayer(el, sheet) {
  const layer = el.closest("[popover]");
  return !!layer && layer !== sheet && sheet.contains(layer);
}
function findScrollAreas(sheet) {
  const view = sheet.ownerDocument.defaultView ?? window;
  return Array.from(sheet.querySelectorAll("*")).filter(
    (el) => /auto|scroll/.test(view.getComputedStyle(el).overflowY)
  );
}
export {
  createScrollSnapDriver
};
