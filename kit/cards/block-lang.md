# Block Lang for Pi (the card)

Block Lang v1 (`kit/block-lang/`): a model answers with a **small UI program**, one statement per line, and the
browser draws it **while it streams**: layout first, each part as its line completes. Every part is App Block markup
(Basecoat) or a UI SDK element (`cards/ui-sdk.md`), so `window.uiAgent.snapshot()` sees every control. The model never
writes HTML, CSS or JavaScript. A subset of OpenUI Lang (MIT, github.com/thesysdev/openui); our own code, no React,
no package, no build step.

## Write it (for the model)

```ui
root = Page("Log In", [form])
form = Form([email, password, remember, login])
email = Input("Email", "email", "you@example.com")
password = Input("Password", "password")
remember = Checkbox("Keep me logged in")
login = Button("Log In", @ToAssistant("Log me in"))
```

1. One statement per line: `name = Component(arg, ...)`, a lowercase name, the whole call on that line.
2. The first line is `root = Page("Title", [a, b])`. Then one line per name used, parents before children.
3. Arguments are positional, in the signature's order; `?` is optional (leave it off the end, or `null` to skip).
4. Values: `"text"`, numbers, `true`/`false`/`null`, `[lists]`, `{"key": value}`, or a name from another line (it may
   come later: until it arrives, it draws nothing).
5. Actions: `@ToAssistant("message")` sends the message and the values of the Form around the button to the chat as
   the person's next turn; `@OpenUrl("https://...")` opens a link (https only). Nothing else runs.
6. A line can sit in a fenced ` ```ui ` block with prose around it: prose and fence lines are skipped.

The 21 components and their signatures: `node kit/block-lang/prompt.mjs` prints the exact prompt section (one line
each). In short: Layout `Page Stack Row Grid Card Form`; Content `Heading Text Badge Metric Alert Image List Table
Chart Progress`; Controls `Button Input Select Checkbox Switch`. `Image(alt)` is a described placeholder: no URLs.

## When a line is wrong

That line is dropped (or its bad argument falls back to the default), everything else draws, and the parser returns
an error with a hint meant to go back to the model:

```
line 4 chart: unknown component "BarChart". Did you mean Chart? Chart(title, type, labels, values) (type: bar|line|area|donut|pie)
line 11 digest: Select's options must be a list of "strings", got "Monday". Signature: Select(label, options, value?)
line 13 delete: @OpenUrl needs an https:// link, got "javascript:alert(1)". Use @OpenUrl("https://...") ...
```

Codes: `unknown-component`, `unknown-action`, `missing-required`, `null-required`, `type-mismatch`, `excess-args`,
`unsafe-url`, `no-name`, `not-a-statement`, `syntax`, `cycle`, and at the end `no-root`, `undefined-name`; warnings
(the line still draws): `unclosed` (brackets closed at the end of the line), `unused`, `syntax` (ignored extra text).
To repair, send `errorsForModel(result.errors)` back and ask for the broken lines only: a later line with the same name
replaces the earlier one.

## Host it (for a page)

```html
<link rel="stylesheet" href="kit/block-lang/block-lang.css">       <!-- or your Tailwind build, see below -->
<script type="importmap">{"imports": { ...every line of vendor/ui-sdk-*/importmap.json, prefixed... }}</script>
<script src="vendor/chartjs-4.6.3/chart.umd.min.js"></script>        <!-- only for Chart -->
<script src="vendor/basecoat-1.3.0/js/basecoat.min.js"></script>
<script src="vendor/basecoat-1.3.0/js/chart.min.js"></script>
<script type="module" src="kit/block-lang/ui-sdk.mjs"></script>    <!-- the agent bridge first, then the elements -->
```

```js
import { createParser } from './block-lang/parser.mjs';
import { createRenderer } from './block-lang/render.mjs';
const library = await (await fetch('./block-lang/components.json')).json();
const parser = createParser(library);
const view = createRenderer(container, { onAction: d => sendTurn(d.message, { ...d.context, values: d.values }) });
for await (const chunk of stream) view.update(parser.feed(chunk));
const result = parser.end(); view.update(result);   // result.errors: the hints above
```

- `update()` keys every element by its statement name: a part whose markup did not change keeps its element (focus,
  typed text, UI SDK state); a changed one is replaced; a Chart shows a skeleton until its line is complete.
- `onAction` gets `{type: 'assistant', message, context, values}`; values are the fields of the button's Form (or the
  whole block), by a name made from each label; passwords are never included. Links carry `data-agent-confirm`.
- `renderToString(result.tree)` gives the same markup as one string ("copy as block", tests).
- Styles: `block-lang.css` is Basecoat 1.3.0 + UI SDK's `web.css` coloured by Basecoat's tokens, built once by the kit's
  pinned Tailwind: `<data>/toolchain/tailwindcss/v4.3.3/tailwindcss -i kit/block-lang/style/input.css -o
  kit/block-lang/block-lang.css --minify` (rebuild after changing render.mjs's classes). An app that builds its own
  Tailwind + Basecoat adds `@source ".../block-lang/render.mjs"` and the `:root` tokens of `style/input.css` instead.

## Demo and tests

- Demo: `python3 -m http.server -d kit 8000`, then `http://127.0.0.1:8000/block-lang/demo/` (two hand-written
  recordings replayed chunk by chunk, one with mistakes; the hints, the actions sent back and an agent snapshot).
- Tests: `node --test kit/block-lang/tests/` (parser, OpenUI-adapted cases, prompt, markup and escaping, demo files;
  `browser.test.mjs` streams into headless Chromium with Playwright from `PLAYWRIGHT_MODULE` or
  `~/Code/test-core/node_modules/playwright`, and is skipped when neither exists).

## Don't

- Don't give the model HTML or `Image` URLs: the allowlist is the safety. Add a component to `components.json` (and its
  markup in `render.mjs`) instead; the prompt and the hints follow by themselves.
- Don't run the model's text anywhere but the parser; never `innerHTML` it.
- Don't teach `$state`, expressions, Query or multi-line statements: v1 does not parse them, and a broken line would cost
  more than one part.
