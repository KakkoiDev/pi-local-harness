// src/foundation/platform/index.ts
import { announce, prepareAnnouncements, setAnnouncer } from "./announce.js";
import {
  buttonElement,
  buttonElementAttrs,
  buttonKeydown,
  buttonKeyup,
  buttonRole,
  opensElsewhere
} from "./button.js";
import { isAndroid, isBrowser, isIOS, isRTL } from "./env.js";
import { measureViewportEarly, trackKeyboard } from "./keyboard.js";
import {
  activeLayers,
  bindPersistentLayer,
  escapeLayer,
  findLayer,
  inPersistentLayer,
  lastClosed,
  lastEscape,
  layerContains,
  layerCount,
  markClosed,
  openedSince,
  persistentLayers,
  pushLayer
} from "./layers.js";
import { layoutBox, layoutOrigin, layoutSize } from "./layout.js";
import {
  activeElement,
  ariaKeyshortcuts,
  composedClosest,
  composedContains,
  formatShortcut,
  hasCommandModifier,
  initialApple,
  isApple,
  matchedShortcut,
  matchesShortcut,
  prefersReducedMotion,
  supportsTopLayer
} from "./platform.js";
import {
  position,
  preparePosition
} from "./position.js";
import { pressedScrollbar } from "./scrollbar.js";
import { isLogical, physicalSide } from "./sides.js";
import {
  afterPaint,
  ahead,
  enforceHidden,
  entering,
  registerUninherited,
  setStyle,
  writeStyle
} from "./style.js";
export {
  activeElement,
  activeLayers,
  afterPaint,
  ahead,
  announce,
  ariaKeyshortcuts,
  bindPersistentLayer,
  buttonElement,
  buttonElementAttrs,
  buttonKeydown,
  buttonKeyup,
  buttonRole,
  composedClosest,
  composedContains,
  enforceHidden,
  entering,
  escapeLayer,
  findLayer,
  formatShortcut,
  hasCommandModifier,
  inPersistentLayer,
  initialApple,
  isAndroid,
  isApple,
  isBrowser,
  isIOS,
  isLogical,
  isRTL,
  lastClosed,
  lastEscape,
  layerContains,
  layerCount,
  layoutBox,
  layoutOrigin,
  layoutSize,
  markClosed,
  matchedShortcut,
  matchesShortcut,
  measureViewportEarly,
  openedSince,
  opensElsewhere,
  persistentLayers,
  physicalSide,
  position,
  prefersReducedMotion,
  prepareAnnouncements,
  preparePosition,
  pressedScrollbar,
  pushLayer,
  registerUninherited,
  setAnnouncer,
  setStyle,
  supportsTopLayer,
  trackKeyboard,
  writeStyle
};
