// src/foundation/motion/presence.ts
import { measured } from "#dev";
import { entering } from "../platform/style.js";
var pendingResets = /* @__PURE__ */ new WeakMap();
function animateIn(el, done) {
  pendingResets.get(el)?.();
  const running = entering.delete(el) ? [] : el.getAnimations?.({ subtree: true }).filter(isTransition);
  const settled = running?.every((animation) => targetOf(animation) !== el);
  el.setAttribute("data-starting-style", "");
  if (running && settled) {
    for (const animation of el.getAnimations?.({ subtree: true }) ?? []) {
      if (isTransition(animation) && !running.some((moving) => continues(animation, moving))) {
        animation.finish();
      }
    }
  }
  let stopWaiting;
  let timer;
  const frame = requestAnimationFrame(
    () => timer = setTimeout(() => {
      el.removeAttribute("data-starting-style");
      if (done) {
        stopWaiting = whenFinished(el, done);
      }
    })
  );
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    stopWaiting?.();
    el.removeAttribute("data-starting-style");
  };
}
function animateEntering(el, done) {
  entering.add(el);
  return animateIn(el, done);
}
var isTransition = (animation) => "transitionProperty" in animation;
var targetOf = (animation) => animation.effect?.target;
var continues = (animation, moving) => targetOf(animation) === targetOf(moving) && animation.transitionProperty === moving.transitionProperty;
function seconds(value) {
  return value.split(",").map((part) => {
    const number = parseFloat(part) || 0;
    return part.trim().endsWith("ms") ? number / 1e3 : number;
  });
}
function longest(el) {
  return Math.max(
    durationOf(getComputedStyle(el)),
    durationOf(getComputedStyle(el, "::backdrop"))
  );
}
function durationOf(style) {
  const pairs = (durations, delays, iterations = "1") => {
    const d = seconds(durations);
    const l = seconds(delays);
    const n = iterations.split(",").map((part) => part.trim() === "infinite" ? 1 : parseFloat(part) || 1);
    return d.map(
      (duration, index) => (duration * (n[index % n.length] ?? 1) + (l[index % l.length] ?? 0)) * 1e3
    );
  };
  return Math.max(
    0,
    ...pairs(style.transitionDuration, style.transitionDelay),
    ...pairs(
      style.animationDuration,
      style.animationDelay,
      style.animationIterationCount
    )
  );
}
function remaining(animations) {
  let longestLeft = 0;
  for (const animation of animations) {
    const timing = animation.effect?.getComputedTiming();
    const end = Number(timing?.endTime);
    if (!timing || !Number.isFinite(end)) {
      continue;
    }
    longestLeft = Math.max(longestLeft, end - (Number(timing.localTime) || 0));
  }
  return longestLeft;
}
var onClock = (animation) => !animation.timeline || !("source" in animation.timeline);
function whenFinished(el, done) {
  let finished = false;
  const animations = el.getAnimations({ subtree: true }).filter(onClock);
  const finish = () => {
    if (finished) {
      return;
    }
    finished = true;
    clearTimeout(timer);
    done();
  };
  const timer = animations.length ? setTimeout(finish, Math.max(longest(el), remaining(animations)) + 50) : void 0;
  if (!animations.length) {
    measured(finish);
  } else {
    Promise.allSettled(animations.map((animation) => animation.finished)).then(
      finish
    );
  }
  return () => {
    finished = true;
    clearTimeout(timer);
  };
}
function writeOpen(el, open) {
  el.toggleAttribute("data-open", open);
  el.toggleAttribute("data-closed", !open);
}
function animateOut(el, done) {
  return exit(el, (settle, animated) => {
    settle(animated);
    done();
  });
}
function animateOutTogether(els, done) {
  let left = els.length;
  let animated = false;
  const settles = [];
  const stops = els.map(
    (el) => exit(el, (settle, moved) => {
      settles.push(settle);
      animated ||= moved;
      if (--left > 0) {
        return;
      }
      settles.forEach((settle2) => settle2(animated));
      done();
    })
  );
  return () => stops.forEach((stop) => stop());
}
function exit(el, finished) {
  pendingResets.get(el)?.();
  el.removeAttribute("data-starting-style");
  el.setAttribute("data-ending-style", "");
  const wasInert = el.hasAttribute("inert");
  if (!wasInert) {
    el.setAttribute("inert", "");
  }
  const Observer = el.ownerDocument?.defaultView?.MutationObserver;
  let written = false;
  const owner = Observer && new Observer(() => written = true);
  owner?.observe(el, { attributeFilter: ["inert"] });
  let frame = 0;
  const reset = () => {
    cancelAnimationFrame(frame);
    pendingResets.delete(el);
    el.removeAttribute("data-ending-style");
    written ||= !!owner?.takeRecords().length;
    owner?.disconnect();
    if (!written) {
      el.toggleAttribute("inert", wasInert);
    }
  };
  const settle = (animated) => {
    if (!animated) {
      return reset();
    }
    pendingResets.set(el, reset);
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(reset);
    });
  };
  let isAnimating = false;
  const stop = whenFinished(el, () => finished(settle, isAnimating));
  isAnimating = true;
  return () => {
    stop();
    reset();
  };
}
export {
  animateEntering,
  animateIn,
  animateOut,
  animateOutTogether,
  writeOpen
};
