// Block Lang v1: the parser. Pure (no DOM, no I/O), incremental, one statement per line.
//
//   const p = createParser(library);          // library = components.json
//   p.feed('root = Page("Hi", [t])\nt = Te');  // -> { statements, errors, partial, tree, ... } after every chunk
//   p.end();                                   // the stream is over: the last line counts, end checks run
//   parse(text, library)                       // the same, in one go
//
// The language is a subset of OpenUI Lang 1.x (https://github.com/thesysdev/openui, spec/language.md, MIT,
// Copyright (c) 2011-2024 Thesys Inc.): `name = Component(positional args)`, strings, numbers, true/false/null,
// [lists], {objects}, references to other statements (usable before they are defined), and two actions,
// @ToAssistant("message") and @OpenUrl("https://..."). Left out on purpose: $state, expressions, @Each/@Filter...,
// Query/Mutation, and statements that run over several lines. A line that breaks costs that line only: it comes back
// as an error with a one-line hint the model can use to fix it, and the rest of the page keeps rendering.

const CLOSER = { '(': ')', '[': ']', '{': '}' };
const OPENERS = new Set(Object.keys(CLOSER));
const CLOSERS = new Set(Object.values(CLOSER));

// ---------------------------------------------------------------- lexer (one line)

/** Tokens of one line. Never throws: an unterminated string is closed (flagged), unknown characters are collected. */
export function lex(line) {
  const out = [], junk = [];
  let i = 0, unclosedString = false;
  const n = line.length;
  while (i < n) {
    const c = line[i];
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
    if (c === '/' && line[i + 1] === '/') break;          // a comment to the end of the line
    if (c === '#') break;
    if (c === '"' || c === "'") {
      const q = c;
      let v = '', j = i + 1, closed = false;
      while (j < n) {
        const d = line[j];
        if (d === q) { closed = true; j++; break; }
        if (d === '\\') {
          const e = line[j + 1];
          if (e === undefined) { v += '\\'; j++; break; }   // ends mid-escape: keep the backslash
          if (e === 'n') v += '\n';
          else if (e === 't') v += '\t';
          else if (e === 'r' && q === '"') v += '\r';
          else if (e === 'u' && q === '"' && /^[0-9a-fA-F]{4}$/.test(line.slice(j + 2, j + 6))) {
            v += String.fromCharCode(parseInt(line.slice(j + 2, j + 6), 16)); j += 6; continue;
          } else v += e;                                      // \" \' \\ and anything else: the character itself
          j += 2; continue;
        }
        v += d; j++;
      }
      if (!closed) unclosedString = true;
      out.push({ t: 'str', v, at: i });
      i = j; continue;
    }
    const num = /^\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(line.slice(i));
    if (num) { out.push({ t: 'num', v: Number(num[0]), at: i }); i += num[0].length; continue; }
    const id = /^[A-Za-z_][A-Za-z0-9_]*/.exec(line.slice(i));
    if (id) { out.push({ t: 'id', v: id[0], at: i }); i += id[0].length; continue; }
    if (c === '@') {
      const a = /^@([A-Za-z_][A-Za-z0-9_]*)/.exec(line.slice(i));
      if (a) { out.push({ t: 'at', v: a[1], at: i }); i += a[0].length; continue; }
    }
    if ('()[]{},:=-'.includes(c)) { out.push({ t: 'p', v: c, at: i }); i++; continue; }
    if (c !== ';') junk.push(c);
    i++;
  }
  return { tokens: out, junk, unclosedString };
}

// ---------------------------------------------------------------- values (one line)

class SyntaxErr extends Error {}

/** Parse the value after `name =`. Unclosed brackets at the end close themselves; a closer that belongs to an outer
 *  bracket closes the inner ones too (`Stack([a, b)` reads as `Stack([a, b])`). Returns { value, rest, fixes }. */
function parseValueTokens(tokens) {
  let pos = 0;
  const fixes = [];                       // notes on brackets we had to close or skip
  const stack = [];                       // expected closers, innermost last
  const peek = () => tokens[pos];

  function value() {
    const t = peek();
    if (!t) return { k: 'missing' };
    if (t.t === 'str') { pos++; return { k: 'lit', v: t.v }; }
    if (t.t === 'num') { pos++; return { k: 'lit', v: t.v }; }
    if (t.t === 'p' && t.v === '-' && tokens[pos + 1]?.t === 'num') { pos += 2; return { k: 'lit', v: -tokens[pos - 1].v }; }
    if (t.t === 'id') {
      pos++;
      if (t.v === 'true') return { k: 'lit', v: true };
      if (t.v === 'false') return { k: 'lit', v: false };
      if (t.v === 'null') return { k: 'lit', v: null };
      if (peek()?.t === 'p' && peek().v === '(') return { k: 'call', name: t.v, args: list('('), at: t.at };
      return { k: 'ref', name: t.v };
    }
    if (t.t === 'at') {
      pos++;
      const args = peek()?.t === 'p' && peek().v === '(' ? list('(') : [];
      return { k: 'action', name: t.v, args };
    }
    if (t.t === 'p' && t.v === '[') return { k: 'arr', items: list('[') };
    if (t.t === 'p' && t.v === '{') return object();
    throw new SyntaxErr(`unexpected "${t.v}"`);
  }

  // `(` args `)` or `[` items `]`; commas optional, trailing commas fine
  function list(open) {
    pos++;
    const close = CLOSER[open];
    stack.push(close);
    const items = [];
    for (;;) {
      const t = peek();
      if (!t) { fixes.push(`added "${close}"`); break; }
      if (t.t === 'p' && t.v === ',') { pos++; continue; }
      if (t.t === 'p' && t.v === close) { pos++; break; }
      if (t.t === 'p' && CLOSERS.has(t.v)) {
        if (stack.slice(0, -1).includes(t.v)) { fixes.push(`added "${close}" before "${t.v}"`); break; }   // closes an outer one: close this first
        fixes.push(`skipped a stray "${t.v}"`); pos++; continue;
      }
      if (t.t === 'p' && (t.v === '=' || t.v === ':')) throw new SyntaxErr(`unexpected "${t.v}" inside ${open}${close}`);
      items.push(value());
    }
    stack.pop();
    return items;
  }

  function object() {
    pos++;
    stack.push('}');
    const entries = [];
    for (;;) {
      const t = peek();
      if (!t) { fixes.push('added "}"'); break; }
      if (t.t === 'p' && t.v === ',') { pos++; continue; }
      if (t.t === 'p' && t.v === '}') { pos++; break; }
      if (t.t === 'p' && CLOSERS.has(t.v)) {
        if (stack.slice(0, -1).includes(t.v)) { fixes.push(`added "}" before "${t.v}"`); break; }
        fixes.push(`skipped a stray "${t.v}"`); pos++; continue;
      }
      if (t.t !== 'id' && t.t !== 'str' && t.t !== 'num') throw new SyntaxErr(`unexpected "${t.v}" where an object key goes`);
      pos++;
      const key = String(t.v);
      if (peek()?.t === 'p' && peek().v === ':') pos++;
      else if (!peek()) { entries.push([key, { k: 'missing' }]); fixes.push('added "}"'); break; }
      else throw new SyntaxErr(`expected ":" after the key "${key}"`);
      entries.push([key, value()]);
    }
    stack.pop();
    return { k: 'obj', entries };
  }

  const v = value();
  return { value: v, rest: tokens.slice(pos), fixes };
}

// ---------------------------------------------------------------- one line -> a statement

const KEYWORD_PREFIX = new Set(['const', 'let', 'var']);

/** Read one line. -> { kind: 'skip' } (blank, fence, comment), { kind: 'prose' }, { kind: 'error', error },
 *  or { kind: 'statement', stmt } where stmt = { name, value, line, raw, issues: [warnings] }. */
export function readLine(raw, line) {
  const text = raw.trim();
  if (!text || text.startsWith('```') || text.startsWith('~~~') || text.startsWith('//') || text.startsWith('#')) return { kind: 'skip' };
  const { tokens, junk, unclosedString } = lex(text);
  let toks = tokens;
  const issues = [];
  if (toks[0]?.t === 'id' && KEYWORD_PREFIX.has(toks[0].v) && toks[1]?.t === 'id' && toks[2]?.v === '=') {
    issues.push({ code: 'syntax', message: `"${toks[0].v}" before the name is not Block Lang`, hint: 'Write name = Component(...) with nothing before the name.', severity: 'warning' });
    toks = toks.slice(1);
  }
  const isStatement = toks[0]?.t === 'id' && toks[1]?.t === 'p' && toks[1].v === '=';
  if (!isStatement) {
    if (toks[0]?.t === 'id' && /^[A-Z]/.test(toks[0].v) && toks[1]?.v === '(') {
      return { kind: 'error', error: { code: 'no-name', line, message: `"${toks[0].v}(...)" has no name`,
        hint: `Give every line a name: ${toks[0].v.toLowerCase()}1 = ${toks[0].v}(...), and list that name in a parent's children.` } };
    }
    if (toks.some(t => t.t === 'p' && t.v === '=') && toks.some(t => t.t === 'p' && t.v === '(')) {
      return { kind: 'error', error: { code: 'not-a-statement', line, message: 'this line is not name = Component(...)',
        hint: 'Each line must be exactly: name = Component(arg, ...), with a lowercase name.' } };
    }
    if (toks[0]?.t === 'id' && toks[1]?.t === 'p' && (toks[1].v === '(' || toks[1].v === '[' || toks[1].v === ':') || toks[0]?.t === 'p' && CLOSERS.has(toks[0].v)) {
      return { kind: 'error', error: { code: 'not-a-statement', line, message: 'a statement continues on this line',
        hint: 'Keep each statement on one line: put the whole Component(...) call after name = on a single line.' } };
    }
    return { kind: 'prose' };
  }
  const name = toks[0].v;
  let parsed;
  try {
    parsed = parseValueTokens(toks.slice(2));
  } catch (e) {
    if (!(e instanceof SyntaxErr)) throw e;
    return { kind: 'error', error: { code: 'syntax', line, statementId: name, message: e.message,
      hint: 'Write name = Component("text", [child1, child2]) with matching brackets and double-quoted strings.' } };
  }
  if (parsed.value.k === 'missing') {
    return { kind: 'error', error: { code: 'syntax', line, statementId: name, message: `nothing after "${name} ="`,
      hint: 'Write name = Component(...) on one line.' } };
  }
  if (junk.length) issues.push({ code: 'syntax', message: `ignored characters: ${[...new Set(junk)].join(' ')}`,
    hint: 'Only names, "strings", numbers, [lists], {objects}, Component(...) and @Action(...) are allowed.', severity: 'warning' });
  if (parsed.rest.length) issues.push({ code: 'syntax', message: `ignored "${parsed.rest.map(t => t.t === 'str' ? JSON.stringify(t.v) : t.v).join(' ')}" after the value`,
    hint: 'One statement per line: name = Component(...), nothing after it.', severity: 'warning' });
  if (unclosedString) parsed.fixes.unshift('closed a string');
  if (parsed.fixes.length) issues.push({ code: 'unclosed', message: `brackets or quotes did not match: ${parsed.fixes.join(', ')}`,
    hint: 'Close every ( [ { and " on the same line.', severity: 'warning' });
  return { kind: 'statement', stmt: { name, value: parsed.value, line, raw: text, issues } };
}

// ---------------------------------------------------------------- the library

/** `Button(label, action?, variant?)`: the one-line signature of a component (required args have no "?"). */
export function signature(name, library) {
  const c = library.components[name];
  return `${name}(${c.args.map(a => a.name + (a.required ? '' : '?')).join(', ')})`;
}

/** The signature plus each enum argument's values: what a hint shows. */
export function fullSignature(name, library) {
  const c = library.components[name];
  const enums = c.args.filter(a => a.type === 'enum').map(a => `${a.name}: ${a.values.join('|')}`);
  return signature(name, library) + (enums.length ? ` (${enums.join('; ')})` : '');
}

function editDistance(a, b) {
  a = a.toLowerCase(); b = b.toLowerCase();
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** The library component a wrong name most likely meant: an alias, the same name in another case, or the nearest. */
export function suggest(name, library) {
  const names = Object.keys(library.components);
  const lower = name.toLowerCase();
  for (const n of names) if (n.toLowerCase() === lower) return n;
  for (const n of names) if ((library.components[n].aliases || []).some(a => a.toLowerCase() === lower)) return n;
  let best = null, bestD = Infinity;
  for (const n of names) { const dd = editDistance(name, n); if (dd < bestD) { best = n; bestD = dd; } }
  if (bestD <= Math.max(2, Math.floor(name.length / 3))) return best;
  for (const n of names) if (lower.includes(n.toLowerCase()) || n.toLowerCase().includes(lower)) return n;
  return null;
}

// ---------------------------------------------------------------- resolve: statements -> the tree

const isComp = v => v && typeof v === 'object' && v.$comp;
const isAction = v => v && typeof v === 'object' && v.$action;

/**
 * Turn statements into the render tree, validating every component against the library.
 * statements: Map name -> stmt (completed), partial: stmt|null (the line still arriving), final: the stream ended.
 * -> { tree, entry, unresolved, orphans, errors }
 * Tree nodes: { key, type, props, stmt, pending } where children-like props hold arrays of nodes,
 * plus { key, type: '_pending' } for a component that draws only once its line is complete (Chart).
 */
export function resolve(statements, partial, library, final = false) {
  const all = new Map(statements);
  if (partial && !(statements.has(partial.name))) all.set(partial.name, { ...partial, pending: true });
  const errors = [];
  const seenErr = new Set();
  const unresolved = new Map();          // name -> statement that used it
  const visited = new Set();
  const useCount = new Map();

  function err(stmt, code, message, hint, extra = {}) {
    if (!stmt || stmt.pending) return;   // the line is still arriving: no errors yet
    const k = `${stmt.name}|${code}|${message}`;
    if (seenErr.has(k)) return;
    seenErr.add(k);
    errors.push({ code, line: stmt.line, statementId: stmt.name, message, hint, ...extra });
  }

  // follow a reference to its statement's value; undefined when missing (or a cycle)
  function deref(v, ctx) {
    if (!v || v.k === 'missing') return { missing: true };
    let guard = 0;
    while (v && v.k === 'ref') {
      const s = all.get(v.name);
      if (!s || ctx.path.includes(v.name) || guard++ > 50) {
        if (!s) unresolved.set(v.name, ctx.stmt);
        else err(ctx.stmt, 'cycle', `"${v.name}" refers back to itself`, 'A component cannot contain itself; remove the loop.');
        return { missing: true, name: v.name };
      }
      visited.add(v.name);
      ctx = { ...ctx, stmt: s, path: [...ctx.path, v.name], refName: v.name };
      v = s.value;
    }
    return { v, ctx };
  }

  function keyFor(base) {
    const n = (useCount.get(base) || 0) + 1;
    useCount.set(base, n);
    return n === 1 ? base : `${base}#${n}`;
  }

  function scalar(v) { return v && v.k === 'lit' && v.v !== null && typeof v.v !== 'object' ? v.v : undefined; }

  // a plain data value (no components) from an AST node; refs followed
  function data(node, ctx) {
    const r = deref(node, ctx);
    if (r.missing) return undefined;
    const v = r.v, c = r.ctx;
    if (v.k === 'lit') return v.v;
    if (v.k === 'arr') return v.items.map(x => data(x, c)).filter(x => x !== undefined);
    if (v.k === 'obj') return Object.fromEntries(v.entries.map(([k, x]) => [k, data(x, c)]));
    if (v.k === 'call') return { $comp: v.name };
    if (v.k === 'action') return { $action: v.name };
    return undefined;
  }

  function action(node, ctx, sig) {
    const r = deref(node, ctx);
    if (r.missing) return undefined;
    const v = r.v, c = r.ctx;
    if (v.k === 'lit' && typeof v.v === 'string') {         // a bare string: a message, or a link when it is https
      return /^https:\/\//i.test(v.v) ? { $action: 'open', url: v.v } : { $action: 'assistant', message: v.v };
    }
    if (v.k !== 'action') { err(c.stmt, 'type-mismatch', 'an action must be @ToAssistant("message") or @OpenUrl("https://...")', `Use: ${sig}`); return undefined; }
    const spec = (library.actions || []).find(a => a.name.toLowerCase() === v.name.toLowerCase());
    if (!spec) {
      err(c.stmt, 'unknown-action', `unknown action "@${v.name}"`, 'Only @ToAssistant("message") and @OpenUrl("https://...") exist.');
      return undefined;
    }
    const first = data(v.args[0], c);
    if (spec.name === 'OpenUrl') {
      const url = typeof first === 'string' ? first.trim() : '';
      if (!/^https:\/\/[^\s"'<>]+$/i.test(url)) {
        if (!c.stmt.pending) err(c.stmt, 'unsafe-url', `@OpenUrl needs an https:// link, got ${JSON.stringify(first ?? null)}`, 'Use @OpenUrl("https://...") for links, or @ToAssistant("...") to ask the chat.');
        return undefined;
      }
      return { $action: 'open', url };
    }
    if (typeof first !== 'string' && typeof first !== 'number') {
      err(c.stmt, 'missing-required', '@ToAssistant needs a message', 'Use @ToAssistant("what the button asks for").');
      return undefined;
    }
    const context = data(v.args[1], c);
    return { $action: 'assistant', message: String(first), ...(context && typeof context === 'object' && !Array.isArray(context) ? { context } : {}) };
  }

  // a children/items list -> nodes
  function childList(node, ctx, parentKey, items) {
    const r = deref(node, ctx);
    if (r.missing) return [];
    let v = r.v, c = r.ctx;
    const list = v.k === 'arr' ? v.items : [v];         // a bare component reads as a list of one
    const out = [];
    list.forEach((el, i) => {
      const rr = deref(el, { ...c, refName: undefined });
      if (rr.missing) return;                             // not arrived yet (or never): left out
      const ev = rr.v, ec = rr.ctx;
      const key = ec.refName ? keyFor(ec.refName) : keyFor(`${parentKey}.${i}`);
      if (ev.k === 'call') { const n = comp(ev, ec, key); if (n) out.push(n); return; }
      if (ev.k === 'lit' && (typeof ev.v === 'string' || typeof ev.v === 'number')) {
        out.push(items ? { key, type: '_item', props: { text: String(ev.v) } } : { key, type: 'Text', props: { text: String(ev.v), tone: 'default' } });
        return;
      }
      if (ev.k === 'lit' && ev.v === null) return;
      err(c.stmt, 'type-mismatch', `${items ? 'items' : 'children'} must be components${items ? ' or strings' : ''}, got ${describe(ev)}`,
        'Put component names in the list: [title, form], each defined on its own line as name = Component(...).');
    });
    return out;
  }

  function describe(v) {
    if (v.k === 'lit') return v.v === null ? 'null' : typeof v.v === 'string' ? `the text ${JSON.stringify(v.v.slice(0, 30))}` : String(v.v);
    if (v.k === 'arr') return 'a list';
    if (v.k === 'obj') return 'an object';
    if (v.k === 'action') return `@${v.name}`;
    if (v.k === 'call') return `${v.name}(...)`;
    return v.k;
  }

  // one component call -> a node (or null when it cannot draw)
  function comp(v, ctx, key) {
    const stmt = ctx.stmt;
    const spec = library.components[v.name];
    if (!spec) {
      const s = suggest(v.name, library);
      err(stmt, 'unknown-component', `unknown component "${v.name}"`,
        s ? `Did you mean ${s}? ${fullSignature(s, library)}` : `Available: ${Object.keys(library.components).join(', ')}`, { component: v.name });
      return null;
    }
    if (stmt?.pending && spec.stream === 'complete') return { key, type: '_pending', props: { of: v.name } };
    const sig = fullSignature(v.name, library);
    if (v.args.length > spec.args.length) {
      err(stmt, 'excess-args', `${v.name} takes ${spec.args.length} argument${spec.args.length > 1 ? 's' : ''}, got ${v.args.length}`, `Signature: ${sig}`, { component: v.name });
    }
    const props = {};
    let dropped = false;
    spec.args.forEach((a, i) => {
      const node = v.args[i];
      let val;
      if (node === undefined || node.k === 'missing') val = undefined;
      else if (a.type === 'children' || a.type === 'items') {
        const r = deref(node, ctx);
        if (r.missing) val = undefined;
        else if (r.v.k === 'lit' && r.v.v === null) val = null;
        else if (r.v.k === 'lit' && a.type === 'children' && typeof r.v.v === 'string') val = [{ key: keyFor(`${key}.${a.name}`), type: 'Text', props: { text: r.v.v, tone: 'default' } }];
        else if (r.v.k === 'lit' || r.v.k === 'obj' || r.v.k === 'action') {
          err(r.ctx.stmt, 'type-mismatch', `${v.name}'s ${a.name} must be a list [ ... ], got ${describe(r.v)}`, `Signature: ${sig}`, { component: v.name });
          val = undefined;
        } else val = childList(node, ctx, `${key}.${a.name}`, a.type === 'items');
      } else if (a.type === 'action') {
        val = action(node, ctx, sig);
      } else {
        const r = deref(node, ctx);
        if (r.missing) val = undefined;
        else {
          const raw = data(node, ctx);
          val = check(a, raw, r.ctx.stmt, v.name, sig);
          if (val === BAD) { if (a.required) { dropped = true; return; } val = a.default; }
        }
      }
      if ((val === undefined || val === null) && a.default !== undefined) val = a.type === 'enum' ? String(a.default) : a.default;
      if ((val === undefined || val === null) && a.required && !(a.nullable && val === null && node && node.k === 'lit')) {
        const unresolvedRef = node && node.k === 'ref' && !all.has(node.name);
        if (!(unresolvedRef && !final)) {
          if (!stmt?.pending) err(stmt, node === undefined || node.k === 'missing' ? 'missing-required' : 'null-required',
            `${v.name} needs its ${a.name}`, `Signature: ${sig}`, { component: v.name });
        }
        dropped = true;
      }
      props[a.name] = val ?? null;
    });
    if (dropped) return null;
    return { key, type: v.name, props, stmt: stmt?.name, pending: !!stmt?.pending };
  }

  const BAD = Symbol('bad');
  function check(a, raw, stmt, comp, sig) {
    if (raw === undefined || raw === null) return raw;
    const bad = (what) => { err(stmt, 'type-mismatch', `${comp}'s ${a.name} must be ${what}, got ${short(raw)}`, `Signature: ${sig}`, { component: comp }); return BAD; };
    switch (a.type) {
      case 'text':
        if (typeof raw === 'string') return raw;
        if (typeof raw === 'number' || typeof raw === 'boolean') return String(raw);
        return bad('a "string"');
      case 'number': {
        if (typeof raw === 'number') return raw;
        if (typeof raw === 'string' && raw.trim() !== '' && !isNaN(Number(raw))) return Number(raw);
        return bad('a number');
      }
      case 'bool':
        if (typeof raw === 'boolean') return raw;
        if (raw === 'true' || raw === 'false') return raw === 'true';
        return bad('true or false');
      case 'enum': {
        const s = String(raw).toLowerCase();
        const hit = a.values.find(x => x.toLowerCase() === s);
        if (hit) return hit;
        if (stmt?.pending) return BAD;    // the word may still be arriving
        return bad(`one of ${a.values.map(x => `"${x}"`).join(', ')}`);
      }
      case 'strings':
        if (Array.isArray(raw) && raw.every(x => typeof x === 'string' || typeof x === 'number')) return raw.map(String);
        return bad('a list of "strings"');
      case 'rows': {
        if (!Array.isArray(raw)) return bad('a list of rows [["a", 1], ["b", 2]]');
        const rows = [];
        for (const r of raw) {
          if (Array.isArray(r) && r.every(x => x === null || typeof x !== 'object')) rows.push(r.map(x => x === null ? '' : String(x)));
          else if (r && typeof r === 'object' && !Array.isArray(r) && !r.$comp) rows.push(Object.values(r).map(x => x === null || typeof x === 'object' ? '' : String(x)));
          else return bad('a list of rows [["a", 1], ["b", 2]]');
        }
        return rows;
      }
      case 'values': {
        const nums = x => Array.isArray(x) && x.every(n => typeof n === 'number' || (typeof n === 'string' && n.trim() !== '' && !isNaN(Number(n))));
        if (nums(raw)) return { '': raw.map(Number) };
        if (raw && typeof raw === 'object' && !Array.isArray(raw) && !raw.$comp && Object.values(raw).length && Object.values(raw).every(nums)) {
          return Object.fromEntries(Object.entries(raw).map(([k, x]) => [k, x.map(Number)]));
        }
        return bad('[numbers] or {"Series": [numbers]}');
      }
      case 'object':
        if (typeof raw === 'object' && !Array.isArray(raw)) return raw;
        return bad('an {object}');
      default:
        return raw;
    }
  }
  function short(x) {
    if (x && x.$comp) return `${x.$comp}(...)`;
    if (x && x.$action) return `@${x.$action}`;
    const s = JSON.stringify(x);
    return s && s.length > 40 ? s.slice(0, 37) + '...' : s;
  }

  // the entry: `root`, else the first statement that is a Page(...) call
  let entry = all.has('root') ? 'root' : null;
  let fallback = false;
  if (!entry) {
    for (const [n, s] of all) if (s.value.k === 'call' && s.value.name === library.root) { entry = n; fallback = true; break; }
  }
  let tree = null;
  if (entry) {
    const s = all.get(entry);
    visited.add(entry);
    const ctx = { stmt: s, path: [entry], refName: entry };
    const r = deref(s.value, ctx);
    if (!r.missing && r.v.k === 'call') tree = comp(r.v, r.ctx, keyFor(entry));
    else if (!r.missing && final) err(s, 'no-root', `${entry} must be a component call`, `Start with: root = ${library.root}("Title", [a, b])`);
  }
  if (final && !entry) {
    errors.push({ code: 'no-root', line: 0, statementId: null, message: 'no root statement',
      hint: `The first line must be: root = ${library.root}("Title", [a, b]), then one line per name.` });
  } else if (final && fallback) {
    errors.push({ code: 'no-root', severity: 'warning', line: all.get(entry).line, statementId: entry,
      message: `no "root" statement; drew "${entry}"`, hint: `Name the top line root: root = ${library.root}(...)` });
  }

  // the statements the drawn tree uses
  const treeNames = new Set();
  (function walk(node) {
    if (!node) return;
    if (node.stmt) treeNames.add(node.stmt);
    for (const v of Object.values(node.props || {})) if (Array.isArray(v)) v.forEach(x => x && typeof x === 'object' && x.key && walk(x));
  })(tree);
  if (entry) treeNames.add(entry);
  for (const n of visited) treeNames.add(n);

  // statements the page never reached: still validated (their errors count), and reported as unused at the end;
  // one that only an unused statement refers to is not reported again
  const unusedComps = [];
  for (const [n, s] of all) {
    if (treeNames.has(n)) continue;
    const ctx = { stmt: s, path: [n], refName: n };
    if (s.value.k === 'call') { comp(s.value, ctx, n); if (library.components[s.value.name]) unusedComps.push(n); }
    else data(s.value, ctx);
  }
  const refsOf = (v, out = new Set()) => {
    if (!v) return out;
    if (v.k === 'ref') out.add(v.name);
    if (v.k === 'call' || v.k === 'action') v.args.forEach(a => refsOf(a, out));
    if (v.k === 'arr') v.items.forEach(a => refsOf(a, out));
    if (v.k === 'obj') v.entries.forEach(([, a]) => refsOf(a, out));
    return out;
  };
  const usedByUnused = new Set(unusedComps.flatMap(n => [...refsOf(all.get(n).value)].filter(r => r !== n)));
  const finalOrphans = unusedComps.filter(n => !usedByUnused.has(n));

  if (final) {
    for (const [name, stmt] of unresolved) {
      err(stmt, 'undefined-name', `"${name}" is used but no line defines it`, `Add a line: ${name} = Component(...), or remove "${name}" from ${stmt.name}.`);
    }
    for (const n of finalOrphans) {
      const s = all.get(n);
      errors.push({ code: 'unused', severity: 'warning', line: s.line, statementId: n, message: `"${n}" is never shown`,
        hint: `Put ${n} in a parent's list, e.g. root = ${library.root}("...", [..., ${n}]), or delete the line.` });
    }
  }
  return { tree, entry, unresolved: [...unresolved.keys()], orphans: finalOrphans, errors };
}

// ---------------------------------------------------------------- the streaming parser

/** An incremental parser: feed(chunk) after each piece of the stream, end() when it stops. */
export function createParser(library) {
  let buf = '', lineNo = 0, ended = false, ignored = 0;
  const statements = new Map();     // name -> stmt (completed lines; a later line with the same name replaces it)
  const lineErrors = [];            // errors of lines that are not statements

  function take(raw, line) {
    const r = readLine(raw, line);
    if (r.kind === 'prose') ignored++;
    else if (r.kind === 'error') {
      lineErrors.push(r.error);
      if (r.error.statementId && statements.has(r.error.statementId)) { /* a broken redefinition keeps the earlier one */ }
    } else if (r.kind === 'statement') {
      if (statements.has(r.stmt.name)) statements.delete(r.stmt.name);   // re-insert: later wins, order follows the stream
      statements.set(r.stmt.name, r.stmt);
    }
  }

  function result() {
    let partial = null;
    if (!ended && buf.trim()) {
      const r = readLine(buf, lineNo + 1);
      if (r.kind === 'statement') partial = { ...r.stmt, pending: true };
    }
    const res = resolve(statements, partial, library, ended);
    const errors = [];
    for (const s of statements.values()) for (const i of s.issues) errors.push({ line: s.line, statementId: s.name, ...i });
    errors.push(...lineErrors, ...res.errors);
    errors.sort((a, b) => (a.line || 0) - (b.line || 0));
    return {
      statements: [...statements.values()].map(({ name, line, raw }) => ({ name, line, raw })),
      partial: partial && { name: partial.name, line: partial.line, raw: partial.raw },
      errors,
      tree: res.tree,
      entry: res.entry,
      unresolved: res.unresolved,
      orphans: res.orphans,
      stats: { lines: lineNo + (partial ? 1 : 0), statements: statements.size, ignored, brokenLines: lineErrors.length },
      done: ended,
    };
  }

  return {
    feed(chunk) {
      if (ended) { reset(); }
      buf += chunk;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const raw = buf.slice(0, i);
        buf = buf.slice(i + 1);
        take(raw, ++lineNo);
      }
      return result();
    },
    end() {
      if (!ended && buf.trim()) take(buf, ++lineNo);
      buf = '';
      ended = true;
      return result();
    },
    result,
    reset,
  };

  function reset() {
    buf = ''; lineNo = 0; ended = false; ignored = 0;
    statements.clear(); lineErrors.length = 0;
  }
}

/** Parse a whole program at once (the same result as streaming it and calling end()). */
export function parse(text, library) {
  const p = createParser(library);
  p.feed(text);
  return p.end();
}

/** The errors as short lines for the model: "line 4 chart: unknown component "BarChart". Did you mean Chart? ..." */
export function errorsForModel(errors, { warnings = false } = {}) {
  return errors.filter(e => warnings || e.severity !== 'warning')
    .map(e => `line ${e.line || '-'}${e.statementId ? ' ' + e.statementId : ''}: ${e.message}. ${e.hint}`).join('\n');
}
