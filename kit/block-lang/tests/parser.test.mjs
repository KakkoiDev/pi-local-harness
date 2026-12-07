// node --test kit/block-lang/tests
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createParser, parse, lex, suggest, errorsForModel, signature } from '../parser.mjs';
import { library, codes, warnings, streamed, shape } from './lib.mjs';

const LOGIN = `root = Page("Log In", [form])
form = Form([email, password, remember, login])
email = Input("Email", "email", "you@example.com")
password = Input("Password", "password")
remember = Checkbox("Keep me logged in")
login = Button("Log In", @ToAssistant("Log me in"))
`;

test('a whole program parses into the tree, no errors', () => {
  const r = parse(LOGIN, library);
  assert.deepEqual(r.errors, []);
  assert.equal(r.entry, 'root');
  assert.equal(r.tree.type, 'Page');
  const form = r.tree.props.children[0];
  assert.equal(form.key, 'form');
  assert.deepEqual(form.props.children.map(c => c.type), ['Input', 'Input', 'Checkbox', 'Button']);
  assert.deepEqual(form.props.children[0].props, { label: 'Email', type: 'email', placeholder: 'you@example.com' });
  assert.deepEqual(form.props.children[3].props.action, { $action: 'assistant', message: 'Log me in' });
  assert.equal(form.props.children[2].props.checked, false, 'defaults fill optional arguments');
});

test('streaming equals parsing, whatever the chunk size', () => {
  const batch = JSON.stringify(parse(LOGIN, library));
  for (const n of [1, 2, 3, 7, 13, 64, 1000]) {
    const { final } = streamed(createParser(library), LOGIN, n);
    assert.equal(JSON.stringify(final), batch, `chunks of ${n}`);
  }
});

test('the page grows while the text arrives: layout first, children as their lines complete', () => {
  const p = createParser(library);
  let r = p.feed('root = Page("Log In", [form])\nform = Form([email, pass');
  assert.equal(r.tree.type, 'Page');
  assert.equal(r.partial.name, 'form');
  assert.deepEqual(r.tree.props.children[0].props.children, [], 'names not defined yet render nothing');
  assert.deepEqual(r.errors, [], 'no errors while a line is still arriving');
  r = p.feed('word])\nemail = Input("Em');
  assert.deepEqual(r.tree.props.children[0].props.children.map(c => c.props.label), ['Em'], 'the pending line draws with its strings closed');
  assert.equal(r.tree.props.children[0].props.children[0].pending, true);
  r = p.feed('ail")\n');
  assert.deepEqual(r.tree.props.children[0].props.children.map(c => c.props.label), ['Email']);
  assert.equal(r.tree.props.children[0].props.children[0].pending, false);
});

test('a broken line costs that line only, and says how to fix it', () => {
  const r = parse(`root = Page("Shop", [title, grid, chart])
title = Heading("Kitchen and Home")
grid = Grid([Card("Mug", [Text("¥1,650")]), Card("Tote", [Text("¥2,800")])])
chart = BarChart("Sales", ["Mon"], [3])
`, library);
  assert.deepEqual(r.tree.props.children.map(c => c.type), ['Heading', 'Grid']);
  assert.deepEqual(codes(r), ['unknown-component']);
  const e = r.errors[0];
  assert.equal(e.statementId, 'chart');
  assert.equal(e.line, 4);
  assert.match(e.hint, /^Did you mean Chart\? Chart\(title, type, labels, values\)/);
  assert.match(errorsForModel(r.errors), /^line 4 chart: unknown component "BarChart"\. Did you mean Chart\?/);
});

test('did you mean: aliases, case, and near spellings', () => {
  assert.equal(suggest('Header', library), 'Heading');
  assert.equal(suggest('button', library), 'Button');
  assert.equal(suggest('Chekbox', library), 'Checkbox');
  assert.equal(suggest('Toggle', library), 'Switch');
  assert.equal(suggest('TextField', library), 'Input');
  assert.equal(suggest('Zebra', library), null);
  const r = parse('root = Page("x", [Zebra("a")])', library);
  assert.match(r.errors[0].hint, /^Available: Page, Stack, Row/);
});

test('wrong arguments: missing, wrong type, wrong enum, too many', () => {
  const r = parse(`root = Page("T", [a, b, c, d, e])
a = Chart("Sales", "bar", ["Mon"])
b = Select("Plan", "Pro")
c = Button("Go", null, "huge")
d = Text("hello", "muted", "extra")
e = Heading(["not", "text"])
`, library);
  const byId = Object.fromEntries(r.errors.map(x => [x.statementId, x]));
  assert.equal(byId.a.code, 'missing-required');
  assert.match(byId.a.hint, /Chart\(title, type, labels, values\) \(type: bar\|line\|area\|donut\|pie\)/);
  assert.equal(byId.b.code, 'type-mismatch');
  assert.equal(r.errors.filter(x => x.statementId === 'b').length, 1, 'one error per broken argument');
  assert.equal(byId.c.code, 'type-mismatch');
  assert.match(byId.c.message, /one of "primary"/);
  assert.equal(byId.d.code, 'excess-args');
  assert.equal(byId.e.code, 'type-mismatch');
  // what still draws: the bad enum falls back to its default, the extra argument is dropped
  assert.deepEqual(r.tree.props.children.map(n => n.type), ['Button', 'Text']);
  assert.equal(r.tree.props.children[0].props.variant, 'primary');
  assert.equal(r.tree.props.children[1].props.tone, 'muted');
});

test('lenient where the meaning is clear', () => {
  const r = parse(`root = Page("T", [Heading("H", 3), Button("Docs", "https://example.com"), Stack(["plain text"]), List(["a", 1]), Progress("Steps", "40"), Card(null, [Text("x")]), Checkbox("a", "true"), Heading("Big", "PRIMARY")])`, library);
  const k = r.tree.props.children;
  assert.equal(k[0].props.level, '3', 'a number for an enum of digits');
  assert.deepEqual(k[1].props.action, { $action: 'open', url: 'https://example.com' }, 'a bare https string is a link');
  assert.equal(k[2].props.children[0].type, 'Text', 'a bare string in children is Text');
  assert.deepEqual(k[3].props.items.map(i => i.props.text), ['a', '1']);
  assert.equal(k[4].props.value, 40);
  assert.equal(k[5].props.title, null, 'Card title may be null');
  assert.equal(k[6].props.checked, true);
  assert.deepEqual(codes(r), ['type-mismatch'], 'only the enum that means nothing is an error');
});

test('Table and Chart data shapes', () => {
  const r = parse(`root = Page("T", [t, c, d])
t = Table(["Name", "Score"], [["Ada", 9], {"n": "Bo", "s": 7}])
c = Chart("Users", "line", ["Jan", "Feb"], {"New": [3, 5], "Back": [1, 2]})
d = Chart("Mix", "donut", ["A", "B"], ["1", 2])
`, library);
  assert.deepEqual(r.errors, []);
  const [t, c, d] = r.tree.props.children;
  assert.deepEqual(t.props.rows, [['Ada', '9'], ['Bo', '7']]);
  assert.deepEqual(c.props.values, { New: [3, 5], Back: [1, 2] });
  assert.deepEqual(d.props.values, { '': [1, 2] });
});

test('actions: only https links, only the two actions', () => {
  const r = parse(`root = Page("T", [a, b, c, d, e])
a = Button("A", @OpenUrl("javascript:alert(1)"))
b = Button("B", @OpenUrl("http://example.com"))
c = Button("C", @Run("rm -rf"))
d = Button("D", @ToAssistant("Plan my week", {"week": 49}))
e = Button("E", @openurl("https://example.com/x?a=1"))
`, library);
  assert.deepEqual(r.errors.map(x => [x.statementId, x.code]), [['a', 'unsafe-url'], ['b', 'unsafe-url'], ['c', 'unknown-action']]);
  const [a, b, c, d, e] = r.tree.props.children;
  for (const n of [a, b, c]) assert.equal(n.props.action, null, 'the refused action is dropped; the button sends its label');
  assert.deepEqual(d.props.action, { $action: 'assistant', message: 'Plan my week', context: { week: 49 } });
  assert.deepEqual(e.props.action, { $action: 'open', url: 'https://example.com/x?a=1' });
});

test('lines that are not statements', () => {
  const r = parse(`Sure! Here is your page.
\`\`\`ui
root = Page("T", [a])
a = Text("ok")
Button("Orphan")
const b = Text("js habit")
  items: [1, 2]
\`\`\`
Hope this helps.`, library);
  assert.equal(r.stats.ignored, 2, 'prose lines are skipped (and counted)');
  assert.deepEqual(r.errors.filter(e => e.severity !== 'warning').map(e => [e.line, e.code]), [[5, 'no-name'], [7, 'not-a-statement']]);
  assert.match(r.errors.find(e => e.code === 'no-name').hint, /button1 = Button\(\.\.\.\)/);
  assert.ok(warnings(r).includes('syntax'), '"const" before a name: a warning, the line still counts');
});

test('one statement per line: an unclosed bracket closes at the end of its line', () => {
  const r = parse(`root = Page("T", [a, b
a = Text("one")
b = Stack([Text("two"), Text("three")
`, library);
  assert.deepEqual(codes(r), []);
  assert.deepEqual(warnings(r), ['unclosed', 'unclosed']);
  assert.deepEqual(r.tree.props.children.map(n => n.type), ['Text', 'Stack']);
  const m = parse('root = Stack([Text("a"), Text("b"))', library);
  assert.deepEqual(m.tree.props.children.map(n => n.props.text), ['a', 'b'], 'a ")" closes the open "[" first');
  assert.match(m.errors[0].message, /added "\]" before "\)"/);
});

test('end checks: no root, undefined names, unused statements', () => {
  let r = parse('a = Text("x")\n', library);
  assert.deepEqual(codes(r), ['no-root']);
  assert.match(r.errors[0].hint, /root = Page\("Title", \[a, b\]\)/);
  r = parse('page = Page("Fallback", [a])\na = Text("x")\n', library);
  assert.equal(r.entry, 'page', 'a Page statement draws when there is no root');
  assert.deepEqual(warnings(r), ['no-root']);
  r = parse('root = Page("T", [a, ghost])\na = Text("x")\nlost = Card("L", [inner])\ninner = Text("i")\n', library);
  assert.deepEqual(codes(r), ['undefined-name']);
  assert.match(r.errors.find(e => e.code === 'undefined-name').hint, /ghost = Component/);
  assert.deepEqual(r.orphans, ['lost'], 'what only an unused statement uses is not reported again');
  const p = createParser(library);
  assert.deepEqual(p.feed('root = Page("T", [a])\n').errors, [], 'while streaming, a missing name is "not yet"');
});

test('later definitions win; a pending one does not replace a completed one', () => {
  const p = createParser(library);
  p.feed('root = Page("T", [a])\na = Text("x")\n');
  let r = p.feed('a = Text("y');
  assert.equal(r.tree.props.children[0].props.text, 'x');
  r = p.feed('")\n');
  assert.equal(r.tree.props.children[0].props.text, 'y');
  assert.equal(r.statements.length, 2);
});

test('a reference cycle does not hang', () => {
  const r = parse('root = Page("T", [a])\na = Stack([b])\nb = Stack([a])\n', library);
  assert.ok(r.tree);
  assert.ok(r.errors.some(e => e.code === 'cycle'));
});

test('keys follow statement names, and stay unique', () => {
  const r = parse('root = Page("T", [a, a, Text("inline")])\na = Text("x")\n', library);
  assert.deepEqual(r.tree.props.children.map(n => n.key), ['a', 'a#2', 'root.children.2']);
});

test('the lexer: escapes, comments, numbers, junk', () => {
  const t = lex(String.raw`a = Text("q\"d\\b\ttA // kept", 'it\'s', -2.5e1) // gone`).tokens;
  assert.deepEqual(t.filter(x => x.t === 'str').map(x => x.v), ['q"d\\b\ttA // kept', "it's"]);
  assert.deepEqual(t.filter(x => x.t === 'num').map(x => x.v), [2.5e1]);
  assert.equal(lex('a = Text("open').unclosedString, true);
  assert.deepEqual(lex('a = <b>').junk, ['<', '>']);
});

test('signature()', () => {
  assert.equal(signature('Button', library), 'Button(label, action?, variant?)');
});

test('every component has groups, args, a use line, and only known types', () => {
  const grouped = library.groups.flatMap(g => g.components);
  assert.deepEqual([...grouped].sort(), Object.keys(library.components).sort());
  for (const [name, c] of Object.entries(library.components)) {
    assert.ok(c.use && c.renders, name);
    for (const a of c.args) assert.ok(a.type in library.types || a.type === 'object', `${name}.${a.name}: ${a.type}`);
    for (const a of c.args) if (a.type === 'enum') assert.ok(a.values.includes(String(a.default ?? a.values[0])), `${name}.${a.name} default`);
  }
});

test('shape helper sanity', () => {
  assert.deepEqual(shape(parse('root = Stack([Text("a")])', library).tree), { type: 'Stack', props: { children: [{ type: 'Text', props: { text: 'a', tone: 'default' } }] } });
});
