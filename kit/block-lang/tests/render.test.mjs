// The renderer's pure part (renderToString / view): markup, escaping, URL rules. The DOM part: browser.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from '../parser.mjs';
import { renderToString, esc } from '../render.mjs';
import { library } from './lib.mjs';

const html = src => renderToString(parse(src, library).tree);

test('maps components to Basecoat markup and UI SDK elements', () => {
  const h = html(`root = Page("Log In", [form])
form = Form([email, pw, remember, plan, dark, go])
email = Input("Email", "email")
pw = Input("Password", "password")
remember = Checkbox("Keep me logged in", true)
plan = Select("Plan", ["Free", "Pro"], "Pro")
dark = Switch("Dark mode")
go = Button("Log In", @ToAssistant("Log me in"), "secondary")`);
  assert.match(h, /^<section class="bl-page grid gap-6" data-bl="root"><h1 class="text-2xl font-semibold">Log In<\/h1>/);
  assert.match(h, /<form class="grid gap-4" novalidate data-bl="form" data-bl-slot="children">/);
  assert.match(h, /<ui-field data-bl="email"><ui-field-label>Email<\/ui-field-label><ui-input><input class="input" name="email" type="email" autocomplete="email"><\/ui-input><\/ui-field>/);
  assert.match(h, /<ui-input data-agent-secret><input class="input" name="password" type="password"/);
  assert.match(h, /<ui-checkbox name="keep_me_logged_in" value="on" default-checked>/);
  assert.match(h, /<ui-select name="plan" placeholder="Choose…" default-value="Pro">/);
  assert.match(h, /<ui-switch name="dark_mode" value="on"><ui-switch-thumb>/);
  assert.match(h, /<ui-button data-bl-action="assistant" data-bl-message="Log me in" data-bl="go"><button type="submit" class="btn w-fit" data-variant="secondary">Log In<\/button><\/ui-button>/);
});

test('charts: Basecoat chart canvas with words, and the same numbers as a table', () => {
  const h = html('root = Stack([Chart("Sales", "area", ["Jan", "Feb"], {"Shop": [3, 9], "Web": [1, 2]})])');
  assert.match(h, /<canvas class="chart aspect-video max-h-80" role="img" aria-label="Sales: area chart of 2 values; highest is Feb with 9" data-chart-type="line"/);
  assert.match(h, /data-chart-series="\{&quot;s0&quot;:\{&quot;label&quot;:&quot;Shop&quot;,&quot;color&quot;:&quot;var\(--chart-1\)&quot;,&quot;surface&quot;:true\}/);
  assert.match(h, /<summary class="text-sm">Show as a table<\/summary>.*<th scope="row">Feb<\/th><td class="text-right tabular-nums">9<\/td><td class="text-right tabular-nums">2<\/td>/);
});

test('every text and attribute is escaped; model text never becomes markup', () => {
  const evil = '<img src=x onerror=alert(1)>"\'&';
  const h = html(`root = Page(${JSON.stringify(evil)}, [Text(${JSON.stringify(evil)}), Button(${JSON.stringify(evil)}), Input(${JSON.stringify(evil)}, "text", ${JSON.stringify(evil)}), Image(${JSON.stringify(evil)}), Table([${JSON.stringify(evil)}], [[${JSON.stringify(evil)}]]), Chart(${JSON.stringify(evil)}, "bar", [${JSON.stringify(evil)}], [1])])`);
  assert.ok(!h.includes('<img'), 'no tag from model text');
  const tags = h.replace(/="[^"]*"/g, '=""').match(/<[^>]*>/g);
  assert.ok(tags.every(t => !/\son[a-z]+=/i.test(t) && !/\sstyle=/i.test(t)), 'no event handler or style attribute in any tag');
  assert.ok(tags.every(t => /^<\/?(section|h1|h2|div|p|ui-button|button|ui-field|ui-field-label|ui-input|input|figure|figcaption|table|thead|tbody|tr|th|td|header|canvas|details|summary|svg|circle|path)[\s>]/.test(t)), 'only the renderer\'s own tags');
  assert.ok(!h.includes('<script'));
  assert.equal(esc(evil), '&lt;img src=x onerror=alert(1)&gt;&quot;&#39;&amp;');
});

test('URLs: only https links from @OpenUrl, with rel=noopener and an agent confirm; Image takes none', () => {
  const h = html(`root = Stack([a, b, c, d])
a = Button("Docs", @OpenUrl("https://example.com/docs?a=1&b=2"))
b = Button("Bad", @OpenUrl("javascript:alert(1)"))
c = Button("Data", @OpenUrl("data:text/html,hi"))
d = Image("https://evil.example/x.png")`);
  assert.match(h, /<ui-button data-agent-confirm="Opens https:\/\/example.com\/docs\?a=1&amp;b=2 in a new tab" data-bl="a"><a class="btn w-fit" href="https:\/\/example.com\/docs\?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">Docs<\/a>/);
  assert.equal((h.match(/href=/g) || []).length, 1, 'one link only');
  assert.ok(!h.includes('javascript:') && !h.includes('data:text'));
  assert.ok(!/src=/.test(h), 'Image draws a placeholder, never loads a URL');
  assert.match(h, /data-bl-message="Bad"/, 'a refused link becomes a button that sends its label');
});

test('a Chart still arriving draws a skeleton, not a half chart', () => {
  const tree = parse('root = Stack([c])\n', library).tree;
  assert.equal(renderToString(tree), '<div class="grid gap-4" data-bl="root" data-bl-slot="children"></div>');
  const { createParser } = awaitParser;
  const p = createParser(library);
  const r = p.feed('root = Stack([c])\nc = Chart("Sales", "bar", ["Mon", "Tu');
  assert.match(renderToString(r.tree), /<div class="skeleton aspect-video w-full rounded-lg" role="status" aria-busy="true" aria-label="Loading Chart" data-bl="c"><\/div>/);
});
import * as awaitParser from '../parser.mjs';

test('List of strings and of components; Grid wraps children in li', () => {
  assert.match(html('root = List(["a", "b"])'), /<ul class="grid gap-2 list-disc ps-5" data-bl="root" data-bl-slot="items"><li data-bl="root.items.0">a<\/li>/);
  assert.match(html('root = List([Checkbox("x")])'), /<ul class="grid gap-2" data-bl="root" data-bl-slot="items"><li data-bl-slot="children"><label/);
  assert.match(html('root = Grid([Card("A", [Text("a")])], 2)'), /<ul class="grid gap-4 sm:grid-cols-2" role="list" data-bl="root" data-bl-slot="children"><li class="grid" data-bl-slot="children"><section class="card"/);
});

test('field names are unique on a page', () => {
  const h = html('root = Stack([Input("Name"), Input("Name"), Input("名前")])');
  assert.deepEqual([...h.matchAll(/name="([^"]+)"/g)].map(m => m[1]), ['name', 'name_2', '名前']);
});
