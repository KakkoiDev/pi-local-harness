// src/foundation/forms/field-root.ts
var roots = /* @__PURE__ */ new WeakSet();
function holdRoot(el) {
  roots.add(el);
  return () => roots.delete(el);
}
function fieldOf(el) {
  const slotted = el.closest('[data-slot="field"]');
  for (let node = el; node && node !== slotted; node = node.parentElement) {
    if (roots.has(node)) {
      return node;
    }
  }
  return slotted;
}
export {
  fieldOf,
  holdRoot
};
