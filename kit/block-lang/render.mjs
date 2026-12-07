// Block Lang v1: the renderer. Turns the parser's tree into Basecoat markup and UI SDK elements.
//
//   const r = createRenderer(container, { onAction });   // onAction({ type, message, context, values, url })
//   r.update(parser.feed(chunk));                         // after every chunk: only what changed is touched
//   renderToString(tree)                                  // the same markup as one HTML string (tests, "copy as block")
//
// Safety: every text and attribute value is escaped; no model text ever becomes a tag, an attribute name, a style or
// a script; the only URL that reaches the page is an https link of @OpenUrl (an <a> with rel="noopener noreferrer",
// marked data-agent-confirm so an agent must ask first). Image never takes a URL: it draws a described placeholder.
//
// No flicker: each component's own markup (without its children) is keyed by its statement name. When a chunk
// arrives, an element whose markup did not change is kept as it is (focus, typed text and UI SDK state stay), a
// changed one is replaced, and its children are moved into the new one.

const SLOT = '\u0000';                 // marks where a slot's children go in a component's own markup

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const ICON_INFO = '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>';
const ICON_ERROR = '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>';

const GRID_COLS = { 1: '', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3', 4: 'sm:grid-cols-2 lg:grid-cols-4' };
const HEADING = { 1: ['h1', 'text-2xl font-semibold'], 2: ['h2', 'text-lg font-semibold'], 3: ['h3', 'text-base font-semibold'] };
const TONE = { default: '', muted: 'text-muted-foreground', small: 'text-muted-foreground text-sm' };
const RATIO = { '16:9': 'aspect-video', '4:3': 'aspect-[4/3]', '1:1': 'aspect-square' };
const CHART_TYPE = { bar: 'bar', line: 'line', area: 'line', donut: 'doughnut', pie: 'pie' };
const AUTOCOMPLETE = { email: 'email', password: 'current-password', tel: 'tel', url: 'url' };

const slot = name => SLOT + name + SLOT;
const variantAttr = v => (v && v !== 'primary' && v !== 'default' ? ` data-variant="${esc(v)}"` : '');
const isNumber = s => /^-?[\d,.]+%?$/.test(String(s).trim()) && /\d/.test(s);

/** A form field name from its label: "Email address" -> "email_address", unique in one render. */
function fieldName(label, names) {
  let base = String(label).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'field';
  let n = base, i = 2;
  while (names.has(n)) n = `${base}_${i++}`;
  names.add(n);
  return n;
}

/**
 * The view of one tree node: { key, html, slots: { name: [views] } }. `html` is the component's own markup with a
 * slot marker where each list of children goes; `slots` hold the children. Pure.
 */
export function view(node, ctx = { names: new Set() }) {
  const p = node.props || {};
  const k = esc(node.key);
  const kids = (list, wrap) => (list || []).map(n => wrap ? wrapView(n, ctx, wrap) : view(n, ctx));
  switch (node.type) {
    case 'Page':
      return { key: node.key, html: `<section class="bl-page grid gap-6" data-bl="${k}"><h1 class="text-2xl font-semibold">${esc(p.title)}</h1><div class="grid gap-4" data-bl-slot="children">${slot('children')}</div></section>`, slots: { children: kids(p.children) } };
    case 'Stack':
      return { key: node.key, html: `<div class="grid gap-4" data-bl="${k}" data-bl-slot="children">${slot('children')}</div>`, slots: { children: kids(p.children) } };
    case 'Row':
      return { key: node.key, html: `<div class="flex flex-wrap gap-3" data-bl="${k}" data-bl-slot="children">${slot('children')}</div>`, slots: { children: kids(p.children) } };
    case 'Grid': {
      const cols = GRID_COLS[Math.max(1, Math.min(4, Math.round(p.columns || 3)))];
      return { key: node.key, html: `<ul class="grid gap-4 ${cols}" role="list" data-bl="${k}" data-bl-slot="children">${slot('children')}</ul>`, slots: { children: kids(p.children, '<li class="grid">') } };
    }
    case 'Card': {
      const head = p.title ? `<header><h2>${esc(p.title)}</h2></header>` : '';
      const foot = p.footer && p.footer.length ? `<footer class="flex flex-wrap gap-2" data-bl-slot="footer">${slot('footer')}</footer>` : '';
      return { key: node.key, html: `<section class="card" data-bl="${k}">${head}<section class="grid gap-4" data-bl-slot="children">${slot('children')}</section>${foot}</section>`,
        slots: { children: kids(p.children), ...(foot ? { footer: kids(p.footer) } : {}) } };
    }
    case 'Form':
      return { key: node.key, html: `<form class="grid gap-4" novalidate data-bl="${k}" data-bl-slot="children">${slot('children')}</form>`, slots: { children: kids(p.children) } };
    case 'Heading': {
      const [tag, cls] = HEADING[p.level] || HEADING[2];
      return leaf(node, `<${tag} class="${cls}" data-bl="${k}">${esc(p.text)}</${tag}>`);
    }
    case 'Text':
      return leaf(node, `<p class="${TONE[p.tone] || ''}" data-bl="${k}">${esc(p.text)}</p>`);
    case 'Badge':
      return leaf(node, `<span class="badge w-fit"${variantAttr(p.variant)} data-bl="${k}">${esc(p.text)}</span>`);
    case 'Metric': {
      const change = p.change ? `<p class="text-sm"><span class="badge" data-variant="secondary">${esc(p.change)}</span></p>` : '';
      return leaf(node, `<div class="card min-w-36 flex-1" data-size="sm" data-bl="${k}"><header><h2 class="text-muted-foreground text-sm font-normal">${esc(p.label)}</h2></header><section class="grid gap-2"><p class="text-3xl font-semibold tabular-nums">${esc(p.value)}</p>${change}</section></div>`);
    }
    case 'Alert': {
      const error = p.variant === 'error';
      const body = p.text ? `<section>${esc(p.text)}</section>` : '';
      return leaf(node, `<div class="alert"${error ? ' data-variant="destructive" role="alert"' : ' role="status"'} data-bl="${k}">${error ? ICON_ERROR : ICON_INFO}<h2>${esc(p.title)}</h2>${body}</div>`);
    }
    case 'Image':
      return leaf(node, `<figure class="grid place-items-center rounded-lg border bg-muted text-muted-foreground ${RATIO[p.ratio] || RATIO['16:9']}" role="img" aria-label="${esc(p.alt)}" data-bl="${k}"><figcaption class="p-4 text-center text-sm">${esc(p.alt)}</figcaption></figure>`);
    case 'List': {
      const items = p.items || [];
      const bullets = items.some(n => n.type === '_item') ? ' list-disc ps-5' : '';
      return { key: node.key, html: `<ul class="grid gap-2${bullets}" data-bl="${k}" data-bl-slot="items">${slot('items')}</ul>`,
        slots: { items: items.map(n => n.type === '_item' ? leaf(n, `<li data-bl="${esc(n.key)}">${esc(n.props.text)}</li>`) : wrapView(n, ctx, '<li>')) } };
    }
    case 'Table': {
      const cols = p.columns || [];
      const head = cols.map(c => `<th>${esc(c)}</th>`).join('');
      const body = (p.rows || []).map(r => `<tr>${cols.map((_, i) => {
        const cell = r[i] ?? '';
        return isNumber(cell) ? `<td class="text-right tabular-nums">${esc(cell)}</td>` : `<td>${esc(cell)}</td>`;
      }).join('')}</tr>`).join('');
      return leaf(node, `<div class="table-container" data-bl="${k}"><table class="table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`);
    }
    case 'Chart':
      return leaf(node, chartHtml(node));
    case 'Progress': {
      const max = p.max > 0 ? p.max : 100;
      const value = Math.max(0, Math.min(max, Number(p.value) || 0));
      return leaf(node, `<ui-progress class="grid gap-2" value="${value}" max="${max}" data-bl="${k}"><div class="flex items-baseline justify-between gap-4 text-sm"><ui-progress-label>${esc(p.label)}</ui-progress-label><ui-progress-value class="text-muted-foreground tabular-nums"></ui-progress-value></div><ui-progress-track><ui-progress-indicator></ui-progress-indicator></ui-progress-track></ui-progress>`);
    }
    case 'Button': {
      const a = p.action || { $action: 'assistant', message: p.label };
      if (a.$action === 'open' && /^https:\/\//i.test(a.url)) {
        return leaf(node, `<ui-button data-agent-confirm="${esc('Opens ' + a.url + ' in a new tab')}" data-bl="${k}"><a class="btn w-fit"${variantAttr(p.variant)} href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${esc(p.label)}</a></ui-button>`);
      }
      const context = a.context ? ` data-bl-context="${esc(JSON.stringify(a.context))}"` : '';
      return leaf(node, `<ui-button data-bl-action="assistant" data-bl-message="${esc(a.message)}"${context} data-bl="${k}"><button type="submit" class="btn w-fit"${variantAttr(p.variant)}>${esc(p.label)}</button></ui-button>`);
    }
    case 'Input': {
      const name = fieldName(p.label, ctx.names);
      const ph = p.placeholder ? ` placeholder="${esc(p.placeholder)}"` : '';
      if (p.type === 'multiline') {
        return leaf(node, `<ui-field data-bl="${k}"><ui-field-label>${esc(p.label)}</ui-field-label><ui-textarea><textarea class="textarea" name="${name}" rows="3"${ph}></textarea></ui-textarea></ui-field>`);
      }
      const ac = AUTOCOMPLETE[p.type] ? ` autocomplete="${AUTOCOMPLETE[p.type]}"` : '';
      const secret = p.type === 'password' ? ' data-agent-secret' : '';
      return leaf(node, `<ui-field data-bl="${k}"><ui-field-label>${esc(p.label)}</ui-field-label><ui-input${secret}><input class="input" name="${name}" type="${esc(p.type || 'text')}"${ac}${ph}></ui-input></ui-field>`);
    }
    case 'Select': {
      const name = fieldName(p.label, ctx.names);
      const opts = p.options || [];
      const dv = p.value && opts.includes(p.value) ? ` default-value="${esc(p.value)}"` : '';
      const items = opts.map(o => `<ui-select-item value="${esc(o)}">${esc(o)}<ui-select-item-indicator></ui-select-item-indicator></ui-select-item>`).join('');
      return leaf(node, `<ui-field data-bl="${k}"><ui-field-label>${esc(p.label)}</ui-field-label><ui-select name="${name}" placeholder="Choose…"${dv}><ui-select-trigger><button type="button"><ui-select-value></ui-select-value></button></ui-select-trigger><ui-select-content>${items}</ui-select-content></ui-select></ui-field>`);
    }
    case 'Checkbox': {
      const name = fieldName(p.label, ctx.names);
      return leaf(node, `<label class="flex items-center gap-2 text-sm" data-bl="${k}"><ui-checkbox name="${name}" value="on"${p.checked ? ' default-checked' : ''}><ui-checkbox-indicator aria-hidden="true"></ui-checkbox-indicator></ui-checkbox><span>${esc(p.label)}</span></label>`);
    }
    case 'Switch': {
      const name = fieldName(p.label, ctx.names);
      return leaf(node, `<label class="flex items-center justify-between gap-4 text-sm" data-bl="${k}"><span>${esc(p.label)}</span><ui-switch name="${name}" value="on"${p.on ? ' default-checked' : ''}><ui-switch-thumb></ui-switch-thumb></ui-switch></label>`);
    }
    case '_pending':
      return leaf(node, `<div class="skeleton aspect-video w-full rounded-lg" role="status" aria-busy="true" aria-label="Loading ${esc(p.of)}" data-bl="${k}"></div>`);
    case '_item':
      return leaf(node, `<li data-bl="${k}">${esc(p.text)}</li>`);
    default:
      return leaf(node, '');
  }
}

function leaf(node, html) { return { key: node.key, html, slots: {} }; }

function wrapView(node, ctx, open) {
  const tag = open.match(/^<(\w+)/)[1];
  const inner = view(node, ctx);
  return { key: node.key + '^' + tag, html: open.replace('>', ' data-bl-slot="children">') + slot('children') + `</${tag}>`, slots: { children: [inner] } };
}

function chartHtml(node) {
  const p = node.props;
  const labels = p.labels || [];
  const series = Object.entries(p.values || {});
  const names = series.map(([n], i) => n || (series.length === 1 ? p.title : `Series ${i + 1}`));
  const rows = labels.map((l, i) => Object.fromEntries([['label', l], ...series.map(([, v], j) => [`s${j}`, v[i] ?? null])]));
  const round = p.type === 'donut' || p.type === 'pie';
  const seriesAttr = Object.fromEntries(series.map((_, j) => [`s${j}`, round ? { label: names[j] } : { label: names[j], color: `var(--chart-${(j % 5) + 1})`, ...(p.type === 'area' ? { surface: true } : {}) }]));
  // the main finding in words: the largest value of the first series
  let words = `${p.title}: ${p.type} chart of ${labels.length} value${labels.length === 1 ? '' : 's'}`;
  if (series.length && labels.length) {
    const first = series[0][1];
    let best = 0;
    first.forEach((v, i) => { if (v > first[best]) best = i; });
    words += `; highest is ${labels[best]} with ${first[best]}`;
  }
  const head = `<tr><th>${esc('')}</th>${names.map(n => `<th class="text-right">${esc(n)}</th>`).join('')}</tr>`;
  const body = labels.map((l, i) => `<tr><th scope="row">${esc(l)}</th>${series.map(([, v]) => `<td class="text-right tabular-nums">${esc(v[i] ?? '')}</td>`).join('')}</tr>`).join('');
  return `<section class="card" data-bl="${esc(node.key)}"><header><h2>${esc(p.title)}</h2></header><section>`
    + `<canvas class="chart aspect-video max-h-80" role="img" aria-label="${esc(words)}" data-chart-type="${CHART_TYPE[p.type] || 'bar'}" data-chart-label-key="label"`
    + ` data-chart-data="${esc(JSON.stringify(rows))}" data-chart-series="${esc(JSON.stringify(seriesAttr))}" data-chart-legend="${series.length > 1 || round}"></canvas>`
    + `<details class="mt-4"><summary class="text-sm">Show as a table</summary><div class="table-container"><table class="table"><thead>${head}</thead><tbody>${body}</tbody></table></div></details>`
    + `</section></section>`;
}

const SLOT_RE = new RegExp(`${SLOT}([^${SLOT}]*)${SLOT}`, 'g');

/** The whole tree as one HTML string (no DOM needed). */
export function renderToString(tree) {
  if (!tree) return '';
  const ctx = { names: new Set() };
  const out = v => v.html.replace(SLOT_RE, (_, name) => (v.slots[name] || []).map(out).join(''));
  return out(view(tree, ctx));
}

/**
 * Render into `container`, again on every update. Options:
 *   onAction({ type: 'assistant', message, context, values })   a button with @ToAssistant was pressed (by a person or
 *                                                                an agent); values = the fields of its Form (or page)
 *   onRendered(newElements)                                      after each update
 * Also dispatches a bubbling `blocklang:action` CustomEvent with the same detail on the container.
 */
export function createRenderer(container, { onAction, onRendered } = {}) {
  const doc = container.ownerDocument;
  const cache = new Map();          // key -> { html, el, slots }
  let fresh = [];

  function element(v, seen) {
    seen.add(v.key);
    let c = cache.get(v.key);
    if (!c || c.html !== v.html) {
      const t = doc.createElement('template');
      t.innerHTML = v.html.replace(SLOT_RE, '');
      const el = t.content.firstElementChild;
      const slots = {};
      for (const name of Object.keys(v.slots)) {
        const sel = `[data-bl-slot="${name}"]`;
        slots[name] = el.matches(sel) ? el : el.querySelector(sel);
      }
      c = { html: v.html, el, slots };
      cache.set(v.key, c);
      fresh.push(el);
    }
    for (const [name, list] of Object.entries(v.slots)) if (c.slots[name]) patch(c.slots[name], list, seen);
    return c.el;
  }

  function patch(parent, views, seen) {
    const els = views.map(v => element(v, seen));
    els.forEach((el, i) => { const cur = parent.children[i]; if (cur !== el) parent.insertBefore(el, cur || null); });
    while (parent.children.length > els.length) parent.lastElementChild.remove();
  }

  function values(scope) {
    const out = {};
    for (const el of scope.querySelectorAll('input[name], textarea[name]')) {
      if (el.closest('ui-checkbox, ui-switch, ui-select')) continue;   // their own hidden inputs: read below
      if (el.type === 'password') continue;                              // never sent back to the chat
      out[el.name] = el.value;
    }
    for (const el of scope.querySelectorAll('ui-checkbox[name], ui-switch[name]')) out[el.getAttribute('name')] = el.hasAttribute('data-checked');
    for (const el of scope.querySelectorAll('ui-select[name]')) {
      const v = el.value ?? el.api?.getValue?.();
      out[el.getAttribute('name')] = v == null ? '' : v;
    }
    return out;
  }

  function fire(button) {
    let context;
    try { context = button.dataset.blContext ? JSON.parse(button.dataset.blContext) : undefined; } catch { context = undefined; }
    const detail = { type: 'assistant', message: button.dataset.blMessage || '', context, values: values(button.closest('form') || container) };
    container.dispatchEvent(new CustomEvent('blocklang:action', { bubbles: true, detail }));
    onAction?.(detail);
  }

  // ui-button fires a non-bubbling `action` event (also when an agent presses it): listen in the capture phase
  const onActionEvent = e => { const b = e.target.closest?.('ui-button[data-bl-action]'); if (b && container.contains(b)) fire(b); };
  // Buttons are type="submit", so Enter in a field presses the form's first one (its `action` event sends it);
  // the form itself never loads a page
  const onSubmit = e => {
    e.preventDefault();
    if (e.submitter) return;          // a button was pressed: its action event already went out
    const b = e.target.querySelector?.('ui-button[data-bl-action]');
    if (b) fire(b);
  };
  container.addEventListener('action', onActionEvent, true);
  container.addEventListener('submit', onSubmit, true);

  return {
    update(result) {
      const tree = result && 'tree' in result ? result.tree : result;
      fresh = [];
      const seen = new Set();
      patch(container, tree ? [view(tree, { names: new Set() })] : [], seen);
      for (const k of cache.keys()) if (!seen.has(k)) cache.delete(k);
      const view_ = doc.defaultView;
      for (const el of fresh) {
        for (const canvas of [...(el.matches('canvas.chart') ? [el] : []), ...el.querySelectorAll('canvas.chart')]) {
          if (canvas.isConnected && view_?.basecoat?.chart) {
            const round = /doughnut|pie/.test(canvas.dataset.chartType);
            try { view_.basecoat.chart(canvas, round ? {} : { options: { scales: { y: { beginAtZero: true, ticks: { display: true, color: 'var(--muted-foreground)' } } } } }); } catch { /* a chart that cannot draw keeps its table */ }
          }
        }
      }
      onRendered?.(fresh);
      return fresh.length;
    },
    destroy() {
      container.removeEventListener('action', onActionEvent, true);
      container.removeEventListener('submit', onSubmit, true);
      cache.clear();
      container.replaceChildren();
    },
  };
}
