// src/autoload.ts
function entryOf(tag, entries) {
  let match;
  for (const entry of entries) {
    const named = [entry, entry.replace(/s$/, "")].some(
      (stem) => tag === `ui-${stem}` || tag.startsWith(`ui-${stem}-`)
    );
    if (named && entry.length > (match?.length ?? 0)) {
      match = entry;
    }
  }
  return match;
}
function componentsBase(scriptUrl) {
  return new URL(new URL(scriptUrl).pathname.replace(/\.js$/, "/"), scriptUrl);
}
function autoload(base, entries, root = document) {
  const requested = /* @__PURE__ */ new Set();
  const shadowRoots = /* @__PURE__ */ new WeakSet();
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        load(node);
      }
    }
  });
  const load = (node) => {
    if (!(node instanceof Element)) {
      return;
    }
    for (const element of [node, ...node.querySelectorAll("*")]) {
      const shadowRoot = element.shadowRoot;
      if (shadowRoot && !shadowRoots.has(shadowRoot)) {
        shadowRoots.add(shadowRoot);
        observer.observe(shadowRoot, { childList: true, subtree: true });
        for (const child of shadowRoot.children) {
          load(child);
        }
      }
      const tag = element.localName;
      if (!tag.startsWith("ui-") || customElements.get(tag)) {
        continue;
      }
      const entry = entryOf(tag, entries);
      if (!entry || requested.has(entry)) {
        continue;
      }
      requested.add(entry);
      void import(
        /* @vite-ignore */
        new URL(`${entry}.js`, base).href
      );
    }
  };
  load(root.documentElement);
  observer.observe(root.documentElement, { childList: true, subtree: true });
  return () => observer.disconnect();
}
export {
  autoload,
  componentsBase,
  entryOf
};
