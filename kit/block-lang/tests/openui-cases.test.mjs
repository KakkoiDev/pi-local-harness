// Cases adapted from OpenUI Lang's conformance fixtures (spec/fixtures/1.0) and parser tests
// (packages/lang-core/src/parser/__tests__/parser.test.ts), https://github.com/thesysdev/openui at 92307648.
//
// The MIT License (MIT). Copyright (c) 2011-2024 Thesys Inc.
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
// documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
// rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
// persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice
// and this permission notice shall be included in all copies or substantial portions of the Software.
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
// WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
// COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
// OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
//
// Changes: component names and arguments mapped to Block Lang's library (components.json); multi-line statements,
// $state, expressions, Query and built-ins dropped (not in Block Lang v1). Where Block Lang differs on purpose, the
// test says so.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createParser, parse } from '../parser.mjs';
import { library, codes, warnings, shape } from './lib.mjs';

const texts = r => r.tree.props.children.map(c => c.props.text);

test('grammar/004-comment-strip (single-line strings)', () => {
  const r = parse(`root = Stack([t, u]) // the page
# a note line
t = Text("a // not a comment")
u = Text('b # not a comment either')`, library);
  assert.deepEqual(texts(r), ['a // not a comment', 'b # not a comment either']);
  assert.deepEqual(r.errors, []);
});

test('grammar/005-lex-escapes', () => {
  const r = parse(String.raw`root = Stack([a, b, c])
a = Text("q\"d\\b\ttA")
b = Text('it\'s')
c = Text('x\ny')`, library);
  assert.deepEqual(texts(r), ['q"d\\b\ttA', "it's", 'x\ny']);
});

test('grammar/006-lex-minus-and-skip (";" skipped, negative numbers)', () => {
  const r = parse('root = Stack([Table(["n"], [[-1], [3], [-5]])]);', library);
  assert.deepEqual(r.tree.props.children[0].props.rows, [['-1'], ['3'], ['-5']]);
  assert.deepEqual(r.errors, []);
});

test('streaming/001-worked-example (chunks split mid-line and mid-name)', () => {
  const chunks = ['root = Stack([header, kpis])\nheader = He', 'ading("Tickets", 1)\nkpis = Row([open', ', closed])\nopen = Metric("Open", "3")\n', 'closed = Metric("Closed", 8)\n'];
  const p = createParser(library);
  for (const c of chunks) p.feed(c);
  const r = p.end();
  assert.deepEqual(r.errors, []);
  assert.deepEqual(shape(r.tree), { type: 'Stack', props: { children: [
    { type: 'Heading', props: { text: 'Tickets', level: '1' } },
    { type: 'Row', props: { children: [
      { type: 'Metric', props: { label: 'Open', value: '3', change: null } },
      { type: 'Metric', props: { label: 'Closed', value: '8', change: null } }] } }] } });
});

test('streaming/006-truncated-string-escape', () => {
  const p = createParser(library);
  p.feed('root = Stack([t])\nt = Text("a');
  const r = p.feed('\\');
  assert.equal(r.tree.props.children[0].props.text, 'a\\');
  assert.equal(r.done, false, 'still incomplete');
});

test('errors/001-unknown-component-dropped', () => {
  const r = parse('root = Stack([Text("a"), chart])\nchart = Sparkle([1, 2])', library);
  assert.deepEqual(texts(r), ['a']);
  assert.deepEqual(r.errors.map(e => [e.code, e.statementId]), [['unknown-component', 'chart']]);
});

test('errors/006-null-required-dropped', () => {
  const r = parse('root = Stack([Text("a"), bad])\nbad = Text(null)', library);
  assert.deepEqual(texts(r), ['a']);
  assert.deepEqual(r.errors.map(e => [e.code, e.statementId]), [['null-required', 'bad']]);
});

test('errors/009-excess-args-dropped', () => {
  const r = parse('root = Stack([t])\nt = Text("a", "muted", "extra")', library);
  assert.deepEqual(r.tree.props.children[0].props, { text: 'a', tone: 'muted' });
  assert.deepEqual(r.errors.map(e => [e.code, e.statementId]), [['excess-args', 't']]);
});

test('errors/007-type-mismatch-enum (falls back to the default)', () => {
  const r = parse('root = Stack([t])\nt = Badge("x", "purple")', library);
  assert.deepEqual(r.tree.props.children[0].props, { text: 'x', variant: 'secondary' });
  assert.deepEqual(r.errors.map(e => [e.code, e.statementId]), [['type-mismatch', 't']]);
});

test('errors/008-type-mismatch-bare-list: Block Lang differs, a bare component is a list of one', () => {
  const r = parse('root = Stack(Text("only"))', library);
  assert.deepEqual(texts(r), ['only']);
  assert.deepEqual(r.errors, []);
});

test('evaluation/004-duplicate-later-wins', () => {
  const r = parse('root = Stack([t])\nt = Text("first")\nt = Text("second")', library);
  assert.deepEqual(texts(r), ['second']);
  assert.deepEqual(r.errors, []);
});

test('evaluation/003-ref-cycle: the reference that closes the loop renders nothing', () => {
  const r = parse('root = Stack([a])\na = Card("A", [b])\nb = Card("B", [a])', library);
  const a = r.tree.props.children[0];
  assert.equal(a.props.title, 'A');
  assert.equal(a.props.children[0].props.title, 'B');
  assert.deepEqual(a.props.children[0].props.children, []);
  assert.deepEqual(codes(r), ['cycle'], 'Block Lang reports the loop so the model can fix it');
});

test('entry/002-first-calls-root-component (Page is the root component)', () => {
  const r = parse('page = Page("Orders", [title])\ntitle = Text("Orders")', library);
  assert.equal(r.tree.type, 'Page');
  assert.deepEqual(warnings(r), ['no-root']);
  assert.deepEqual(codes(r), []);
});

test('entry/007-no-root-component-call', () => {
  const r = parse('title = Text("Orders")', library);
  assert.equal(r.tree, null);
  assert.deepEqual(codes(r), ['no-root']);
});

test('parser.test: unresolved refs are dropped from children, and fill in when defined later', () => {
  const p = createParser(library);
  let r = p.feed('root = Stack([a, b])\na = Text("A")\n');
  assert.deepEqual(texts(r), ['A']);
  assert.deepEqual(r.unresolved, ['b']);
  assert.deepEqual(r.errors, []);
  r = p.feed('b = Text("B")\n');
  assert.deepEqual(texts(r), ['A', 'B']);
  assert.deepEqual(r.unresolved, []);
});

test('parser.test: unknown and invalid components are dropped from arrays', () => {
  const r = parse('root = Stack([Ghost("a"), Text(), Text("ok")])', library);
  assert.deepEqual(texts(r), ['ok']);
  assert.deepEqual(codes(r).sort(), ['missing-required', 'unknown-component']);
});

test('parser.test: last-wins line by line, character by character, and across chunks', () => {
  const text = 'root = Stack([a])\na = Text("x")\na = Text("y")\n';
  for (const step of [1, 5, text.length]) {
    const p = createParser(library);
    for (let i = 0; i < text.length; i += step) p.feed(text.slice(i, i + step));
    assert.deepEqual(texts(p.end()), ['y'], `step ${step}`);
  }
  const p = createParser(library);
  p.feed('root = Stack([a])\na = Text("x")\n');
  assert.deepEqual(texts(p.feed('a = Text("y')), ['x'], 'a pending redefinition does not clobber');
  assert.deepEqual(texts(p.feed('")\n')), ['y']);
});

test('parser.test: unreachable statements are reported at the end, not while streaming', () => {
  const p = createParser(library);
  p.feed('root = Stack([a])\na = Text("a")\nlonely = Text("x")\n');
  assert.deepEqual(p.result().orphans, ['lonely']);
  assert.deepEqual(warnings(p.result()), []);
  assert.deepEqual(warnings(p.end()), ['unused']);
});
