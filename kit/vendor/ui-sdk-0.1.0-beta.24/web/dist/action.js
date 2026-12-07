// src/action.ts
import { canceledAction } from "@ui-sdk/core/renderer";
function waitList() {
  const waiting = [];
  let dispatching = true;
  const waitUntil = (promise) => {
    if (!dispatching) {
      throw new DOMException(
        "waitUntil() can only be called while the event dispatches.",
        "InvalidStateError"
      );
    }
    waiting.push(promise);
  };
  const done = () => {
    dispatching = false;
    return waiting;
  };
  return { waitUntil, done };
}
var actionOf = (el) => (_event, details) => {
  const { waitUntil, done } = waitList();
  const proceed = el.dispatchEvent(
    new CustomEvent("action", {
      cancelable: true,
      composed: true,
      detail: { ...details, waitUntil }
    })
  );
  const waiting = done();
  if (!proceed) {
    return canceledAction;
  }
  return waiting.length ? Promise.all(waiting) : void 0;
};
export {
  actionOf,
  waitList
};
