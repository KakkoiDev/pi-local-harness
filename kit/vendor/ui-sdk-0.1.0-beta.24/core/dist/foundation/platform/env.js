// src/foundation/platform/env.ts
var isBrowser = typeof window !== "undefined" && typeof document !== "undefined";
function isIOS() {
  return isBrowser && (/iP(hone|ad|od)/.test(navigator.platform) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
function isAndroid() {
  return isBrowser && /Android/i.test(navigator.userAgent);
}
function isRTL(el) {
  return !!el && isBrowser && getComputedStyle(el).direction === "rtl";
}
export {
  isAndroid,
  isBrowser,
  isIOS,
  isRTL
};
