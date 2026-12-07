// The renderer in a real browser (headless Chromium through Playwright): a streamed program renders the expected
// roles and labels, keeps its elements (and what a person typed) while later chunks arrive, sends actions back with
// the form's values, and the UI SDK agent bridge (window.uiAgent) sees and drives every control.
// Needs Node Playwright: PLAYWRIGHT_MODULE=/path/to/node_modules/playwright, or ~/Code/test-core/node_modules.
// Skipped (not failed) when it is not there.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { serve } from './static-server.mjs';

const candidates = [process.env.PLAYWRIGHT_MODULE, `${homedir()}/Code/test-core/node_modules/playwright`].filter(Boolean);
const found = candidates.find(p => existsSync(p));
const skip = found ? false : 'Playwright not found (set PLAYWRIGHT_MODULE)';
const KIT = fileURLToPath(new URL('../../', import.meta.url));

let server, browser, page;
const pageErrors = [];
before(async () => {
  if (skip) return;
  const { chromium } = createRequire(import.meta.url)(found);
  server = await serve(KIT);
  browser = await chromium.launch();
  page = await browser.newPage();
  page.on('pageerror', e => pageErrors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') pageErrors.push(m.text()); });
  await page.goto(`${server.url}/block-lang/demo/`);
  await page.waitForFunction(() => window.uiAgent && customElements.get('ui-button'));
  // a fresh area to stream into, with a helper that feeds a chunk and renders
  await page.evaluate(async () => {
    const { createParser } = await import('../parser.mjs');
    const { createRenderer } = await import('../render.mjs');
    const library = await (await fetch('../components.json')).json();
    window.T = {
      start() {
        document.querySelector('#t-area')?.remove();
        const area = document.createElement('div');
        area.id = 't-area';
        document.body.prepend(area);
        this.actions = [];
        this.parser = createParser(library);
        this.renderer?.destroy();
        this.renderer = createRenderer(area, { onAction: d => this.actions.push(d) });
      },
      feed(text) { const r = this.parser.feed(text); this.renderer.update(r); return r.errors.length; },
      end() { const r = this.parser.end(); this.renderer.update(r); return r.errors; },
    };
  });
});
after(async () => { await browser?.close(); await server?.close(); });

const HABITS = `Here is your tracker.
\`\`\`ui
root = Page("Habits", [summary, today, chart, actions])
summary = Row([Metric("Streak", "12 days", "+2"), Metric("Done today", "2 of 4")])
today = Card("Today", [habits])
habits = List([water, walk, read])
water = Checkbox("Drink 2 liters of water", true)
walk = Checkbox("Walk 30 minutes")
read = Checkbox("Read 20 pages")
chart = Chart("Habits done per day", "bar", ["Mon", "Tue", "Wed"], [4, 3, 4])
actions = Row([add, Button("Docs", @OpenUrl("https://example.com/habits"), "ghost"), Button("Bad", @OpenUrl("javascript:alert(1)"))])
add = Button("Add a Habit", @ToAssistant("Add a habit", {"from": "tracker"}))
\`\`\`
`;

async function stream(text, size = 5) {
  await page.evaluate(() => window.T.start());
  for (let i = 0; i < text.length; i += size) await page.evaluate(t => window.T.feed(t), text.slice(i, i + size));
  return page.evaluate(() => window.T.end());
}

test('a streamed program renders the expected roles and labels', { skip }, async () => {
  const errors = await stream(HABITS, 7);
  assert.deepEqual(errors.map(e => e.code), ['unsafe-url']);
  const area = page.locator('#t-area');
  await area.getByRole('heading', { name: 'Habits', level: 1 }).waitFor();
  assert.equal(await area.getByRole('heading', { name: 'Today', exact: true }).count(), 1);
  assert.equal(await area.getByRole('checkbox', { name: 'Drink 2 liters of water' }).getAttribute('aria-checked'), 'true');
  assert.equal(await area.getByRole('checkbox', { name: 'Walk 30 minutes' }).getAttribute('aria-checked'), 'false');
  assert.equal(await area.getByRole('button', { name: 'Add a Habit' }).count(), 1);
  assert.equal(await area.getByRole('link', { name: 'Docs' }).getAttribute('href'), 'https://example.com/habits');
  assert.equal(await area.getByRole('link', { name: 'Docs' }).getAttribute('rel'), 'noopener noreferrer');
  assert.equal(await area.getByRole('button', { name: 'Bad' }).count(), 1, 'the refused link is a plain button');
  assert.equal(await area.locator('[href^="javascript"]').count(), 0);
  assert.match(await area.getByRole('img', { name: /^Habits done per day: bar chart/ }).getAttribute('aria-label'), /highest is Mon with 4/);
  await page.waitForFunction(() => !!Chart.getChart(document.querySelector('#t-area [data-bl="chart"] canvas')), null, { timeout: 5000 });   // Chart.js drew it (the wrapper moves the chart class to a container)
});

test('the agent bridge sees the rendered controls and can drive them; actions come back with values', { skip }, async () => {
  await stream(HABITS, 11);
  const snap = await page.evaluate(() => window.uiAgent.snapshot().filter(c => !c.offPage).map(c => ({ component: c.component, label: c.label, actions: c.actions })));
  const labels = snap.map(c => `${c.component}:${c.label}`);
  for (const l of ['checkbox:Drink 2 liters of water', 'checkbox:Walk 30 minutes', 'checkbox:Read 20 pages', 'button:Add a Habit', 'button:Docs', 'button:Bad']) {
    assert.ok(labels.includes(l), `${l} in ${labels.join(', ')}`);
  }
  const docs = await page.evaluate(() => window.uiAgent.snapshot().find(c => c.label === 'Docs'));
  assert.match(docs.confirm || '', /Opens https:\/\/example.com\/habits/, 'a link asks before an agent follows it');
  const res = await page.evaluate(() => window.uiAgent.act({ steps: [{ ref: 'Read 20 pages', action: 'setChecked', args: [true] }, { ref: 'Add a Habit', action: 'press' }] }));
  assert.equal(res.ok, true, JSON.stringify(res));
  const actions = await page.evaluate(() => window.T.actions);
  assert.equal(actions.length, 1);
  assert.equal(actions[0].type, 'assistant');
  assert.equal(actions[0].message, 'Add a habit');
  assert.deepEqual(actions[0].context, { from: 'tracker' });
  assert.equal(actions[0].values.read_20_pages, true);
  assert.equal(actions[0].values.walk_30_minutes, false);
});

test('a form sends its own values, never a password; Enter submits through the first button', { skip }, async () => {
  await stream(`root = Page("Log In", [form, other])
form = Form([email, password, plan, go])
email = Input("Email", "email")
password = Input("Password", "password")
plan = Select("Plan", ["Free", "Pro"], "Pro")
go = Button("Log In", @ToAssistant("Log me in"))
other = Input("Outside the form")
`);
  const area = page.locator('#t-area');
  assert.equal(await area.getByRole('textbox', { name: 'Email' }).count(), 1);
  assert.equal(await area.getByRole('combobox', { name: 'Plan' }).count(), 1);
  const res = await page.evaluate(() => window.uiAgent.act({ steps: [
    { ref: 'Email', action: 'setValue', args: ['ada@example.com'] },
    { ref: 'Password', action: 'setValue', args: ['hunter2'] },
    { ref: 'Log In', action: 'press' }] }));
  assert.equal(res.ok, true, JSON.stringify(res));
  const snapPw = await page.evaluate(() => window.uiAgent.snapshot().find(c => c.label === 'Password'));
  assert.equal(snapPw.value, '[redacted]', 'the agent may fill the password but never read it');
  let actions = await page.evaluate(() => window.T.actions);
  assert.deepEqual(actions[0].values, { email: 'ada@example.com', plan: 'Pro' });
  await area.getByRole('textbox', { name: 'Email' }).press('Enter');
  actions = await page.evaluate(() => window.T.actions);
  assert.equal(actions.length, 2);
  assert.equal(actions[1].message, 'Log me in');
});

test('no flicker: finished components keep their element (and what was typed) while later chunks arrive', { skip }, async () => {
  await page.evaluate(() => window.T.start());
  await page.evaluate(() => window.T.feed('root = Page("Profile", [form, note])\nform = Form([name, bio])\nname = Input("Name")\n'));
  const area = page.locator('#t-area');
  await area.getByRole('textbox', { name: 'Name' }).fill('Ada');
  await page.evaluate(() => { window.keep = { page: document.querySelector('#t-area [data-bl="root"]'), name: document.querySelector('#t-area [data-bl="name"]') }; });
  const rest = 'bio = Input("About you", "multiline")\nnote = Alert("Saved as you type", "Nothing leaves this page.")\n';
  for (let i = 0; i < rest.length; i += 3) await page.evaluate(t => window.T.feed(t), rest.slice(i, i + 3));
  await page.evaluate(() => window.T.end());
  const kept = await page.evaluate(() => ({
    page: window.keep.page === document.querySelector('#t-area [data-bl="root"]'),
    name: window.keep.name === document.querySelector('#t-area [data-bl="name"]') && window.keep.name.isConnected,
    value: document.querySelector('#t-area input[name="name"]').value,
  }));
  assert.deepEqual(kept, { page: true, name: true, value: 'Ada' });
  assert.equal(await area.getByRole('textbox', { name: 'About you' }).count(), 1);
  assert.equal(await area.getByRole('status').filter({ hasText: 'Saved as you type' }).count(), 1);
});

test('model text never becomes markup in the page', { skip }, async () => {
  const evil = '<img src=x onerror="window.pwned=1">';
  await stream(`root = Page(${JSON.stringify(evil)}, [Text(${JSON.stringify(evil)}), Button(${JSON.stringify(evil)}), Image(${JSON.stringify(evil)})])\n`);
  const r = await page.evaluate(() => ({ imgs: document.querySelectorAll('#t-area img').length, pwned: !!window.pwned, h1: document.querySelector('#t-area h1').textContent }));
  assert.deepEqual(r, { imgs: 0, pwned: false, h1: '<img src=x onerror="window.pwned=1">' });
});

test('the demo replays a recording to the end without page errors', { skip }, async () => {
  await page.goto(`${server.url}/block-lang/demo/?autoplay&speed=0&recording=${encodeURIComponent('Settings, with mistakes')}`);
  await page.waitForFunction(() => window.blockLangDemo?.done);
  assert.match(await page.textContent('#errors'), /line 10 push: unknown component "Toggle"\. Did you mean Switch\?/);
  assert.equal(await page.locator('#screen').getByRole('switch', { name: 'Email me about replies' }).count(), 1);
  assert.deepEqual(pageErrors, []);
});
