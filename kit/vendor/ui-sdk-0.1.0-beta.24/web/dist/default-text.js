// src/default-text.ts
function showDefaultText(owner, instance, selector, text) {
  const update = () => {
    const parts = Array.from(
      owner.querySelectorAll(selector)
    ).filter((el) => el.closest(owner.localName) === owner);
    parts.forEach((el, index) => {
      if (!("text" in el.dataset) && el.childNodes.length) {
        return;
      }
      el.dataset.text = "";
      const next = text(el, instance, index);
      if (el.textContent !== next) {
        el.textContent = next;
      }
    });
  };
  const unsubscribe = instance.subscribe(update);
  queueMicrotask(update);
  return unsubscribe;
}
export {
  showDefaultText
};
