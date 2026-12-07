// src/preferences.ts
import { claimTag, upgradeProperties, whenGone } from "./define-element.js";
function definePreferencesElements() {
  if (!claimTag("ui-preferences")) {
    return;
  }
  customElements.define(
    "ui-preferences",
    class extends HTMLElement {
      #preferences = [];
      #stop;
      get preferences() {
        return this.#preferences;
      }
      set preferences(list) {
        this.#preferences = list;
        if (this.isConnected) {
          this.#start();
        }
      }
      connectedCallback() {
        upgradeProperties(this, ["preferences"]);
        this.style.display ||= "contents";
        if (!this.#stop) {
          this.#start();
        }
      }
      disconnectedCallback() {
        whenGone(this, () => this.#teardown());
      }
      #start() {
        this.#teardown();
        const list = this.#preferences;
        const write = () => {
          for (const preference of list) {
            ;
            (preference.global ? document.documentElement : this).setAttribute(
              preference.attribute,
              preference.get().value
            );
          }
        };
        const stops = list.map((preference) => preference.subscribe(write));
        write();
        this.#stop = () => stops.forEach((stop) => stop());
      }
      #teardown() {
        this.#stop?.();
        this.#stop = void 0;
      }
    }
  );
}
export {
  definePreferencesElements
};
