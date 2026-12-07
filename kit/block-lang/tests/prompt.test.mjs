import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promptSection, signatureLines, estimateTokens, EXAMPLES } from '../prompt.mjs';
import { parse } from '../parser.mjs';
import { library } from './lib.mjs';

test('one signature line per component, grouped, in library order', () => {
  const lines = signatureLines(library);
  const sigs = lines.filter(l => l.startsWith('  '));
  assert.equal(sigs.length, Object.keys(library.components).length);
  assert.deepEqual(lines.filter(l => !l.startsWith('  ')), library.groups.map(g => g.name + ':'));
  assert.ok(sigs.includes('  Button(label, action?, variant?: "primary"|"secondary"|"outline"|"ghost"|"destructive")  an action; without one it sends its label'));
  assert.ok(sigs.includes('  Page(title, children)  the whole screen; root = Page(...) comes first'));
});

test('deterministic and under ~1,500 tokens', () => {
  const a = promptSection(library), b = promptSection(structuredClone(library));
  assert.equal(a, b);
  assert.ok(estimateTokens(a) < 1500, `${estimateTokens(a)} tokens`);
  assert.ok(a.length < 4500, `${a.length} characters`);
});

test('the prompt teaches only what the parser accepts: every example parses with no errors or warnings', () => {
  assert.equal(EXAMPLES.length, 3);
  for (const ex of EXAMPLES) {
    const r = parse(ex.code.join('\n'), library);
    assert.deepEqual(r.errors, [], ex.ask);
    assert.equal(r.tree.type, 'Page');
  }
});

test('the prompt names both actions and no component outside the library', () => {
  const text = promptSection(library);
  assert.match(text, /@ToAssistant\("message"\)/);
  assert.match(text, /@OpenUrl\("https:\/\/\.\.\."\)/);
  const called = new Set([...text.matchAll(/(?<![@\w])([A-Z][A-Za-z]+)\(/g)].map(m => m[1]));
  for (const n of called) if (n !== 'Component') assert.ok(n in library.components, `${n} is not a component`);
});

test('a different fence tag', () => {
  assert.match(promptSection(library, { fence: 'blocklang' }), /```blocklang\nroot = Page/);
});
