// Dashboard and charts (a capability chosen in Project Start): the pinned chart library, its licence and its place in the
// offline shell.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const file = path => readFileSync(new URL(`../${path}`, import.meta.url));
const PINNED = 'aa7281a46b2bee72d57d87f710ff7d4e085b6c44681b0eb79556dd2513c96ea8'; // Chart.js 4.6.3 (the kit's libraries.json)

test('the chart library is the pinned version, with its licence', () => {
  assert.equal(createHash('sha256').update(file('vendor/chart.js-4.6.3/chart.umd.min.js')).digest('hex'), PINNED, 'vendor/chart.js-4.6.3/chart.umd.min.js is not Chart.js 4.6.3');
  assert.match(String(file('vendor/chart.js-4.6.3/LICENSE.md')), /MIT/);
});

test('Basecoat\'s chart wrapper comes with it, with its licence', () => {
  for (const name of ['chart.min.js', 'all.min.js']) assert.ok(file(`vendor/basecoat/${name}`).length > 0, name);
  assert.match(String(file('vendor/basecoat/LICENSE.md')), /MIT/);
});

test('the offline shell caches them', () => {
  for (const path of ['vendor/chart.js-4.6.3/chart.umd.min.js', 'vendor/basecoat/chart.min.js']) assert.ok(String(file('sw.js')).includes(`'${path}'`), path);
});
