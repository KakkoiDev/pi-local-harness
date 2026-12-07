import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from '../parser.mjs';
import { library } from './lib.mjs';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');

test('the demo page embeds the vendored UI SDK import map, every entry, prefixed', () => {
  const vendored = JSON.parse(read('../../vendor/ui-sdk-0.1.0-beta.24/importmap.json')).imports;
  const html = read('../demo/index.html');
  const embedded = JSON.parse(html.match(/<script type="importmap">\s*([\s\S]*?)\s*<\/script>/)[1]).imports;
  assert.deepEqual(embedded, Object.fromEntries(Object.entries(vendored).map(([k, v]) => [k, '../../vendor/ui-sdk-0.1.0-beta.24/' + v])));
});

test('the recordings: the clean one parses with no errors, the other has the four mistakes it shows', () => {
  const rec = JSON.parse(read('../demo/recordings.json'));
  for (const r of Object.values(rec)) assert.equal(r.chunks.map(c => c[0]).join(''), r.text);
  assert.deepEqual(parse(rec['Habit tracker'].text, library).errors, []);
  const bad = parse(rec['Settings, with mistakes'].text, library).errors;
  assert.deepEqual(bad.map(e => [e.statementId, e.code]), [['push', 'unknown-component'], ['digest', 'type-mismatch'], ['delete', 'unsafe-url'], ['docs', 'unused']]);
});
