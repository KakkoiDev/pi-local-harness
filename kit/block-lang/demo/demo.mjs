// The demo: replay a recording through the parser and renderer, chunk by chunk.
import { createParser, errorsForModel } from '../parser.mjs';
import { createRenderer } from '../render.mjs';

const $ = id => document.getElementById(id);
const library = await (await fetch('../components.json')).json();
const recordings = await (await fetch('recordings.json')).json();

for (const name of Object.keys(recordings)) $('recording').append(new Option(name, name));
const params = new URLSearchParams(location.search);
if (params.get('recording')) $('recording').value = params.get('recording');
if (params.get('speed')) $('speed').value = params.get('speed');

const renderer = createRenderer($('screen'), {
  onAction(detail) { $('actions').textContent = JSON.stringify(detail, null, 2); },
});
let run = 0;
window.blockLangDemo = { done: false, result: null, created: 0 };

async function play() {
  const my = ++run;
  const rec = recordings[$('recording').value];
  const speed = Number($('speed').value);
  const parser = createParser(library);
  window.blockLangDemo = { done: false, result: null, created: 0 };
  $('source').textContent = '';
  $('errors').textContent = 'None.';
  $('actions').textContent = 'Nothing yet.';
  renderer.update(null);
  let i = 0;
  for (const [text, ms] of rec.chunks) {
    if (my !== run) return;
    $('source').textContent += text;
    const result = parser.feed(text);
    window.blockLangDemo.created += renderer.update(result);
    $('progress').textContent = `Chunk ${++i} of ${rec.chunks.length}, ${result.statements.length} statements`;
    if (speed > 0) await new Promise(r => setTimeout(r, ms / speed));
  }
  const result = parser.end();
  renderer.update(result);
  $('progress').textContent = `Done: ${result.statements.length} statements, ${result.errors.filter(e => e.severity !== 'warning').length} errors`;
  $('errors').textContent = errorsForModel(result.errors, { warnings: true }) || 'None.';
  Object.assign(window.blockLangDemo, { done: true, result });
}

$('play').addEventListener('click', play);
$('snapshot').addEventListener('click', () => { $('agent').textContent = JSON.stringify(window.uiAgent?.snapshot(), null, 1); });
if (params.has('autoplay')) play();
