import { readFileSync } from 'node:fs';
export const library = JSON.parse(readFileSync(new URL('../components.json', import.meta.url), 'utf8'));
export const codes = r => r.errors.filter(e => e.severity !== 'warning').map(e => e.code);
export const warnings = r => r.errors.filter(e => e.severity === 'warning').map(e => e.code);
/** feed a text in pieces of n characters, then end() */
export function streamed(parser, text, n) {
  let last;
  for (let i = 0; i < text.length; i += n) last = parser.feed(text.slice(i, i + n));
  return { last, final: parser.end() };
}
/** the tree without keys/stmt bookkeeping: type + props, children-like props mapped */
export function shape(node) {
  if (!node) return null;
  const props = {};
  for (const [k, v] of Object.entries(node.props || {})) props[k] = Array.isArray(v) && v.every(x => x && x.type) ? v.map(shape) : v;
  return { type: node.type, props };
}
