// src/forward-attributes.ts
function forwardAttributes(host, input, names) {
  const move = (keep) => {
    for (const name of names) {
      const value = host.getAttribute(name);
      if (value === null) {
        continue;
      }
      if (!keep || !input.hasAttribute(name)) {
        input.setAttribute(name, value);
      }
      host.removeAttribute(name);
    }
  };
  move(true);
  new MutationObserver(() => move(false)).observe(host, {
    attributeFilter: [...names]
  });
}
export {
  forwardAttributes
};
