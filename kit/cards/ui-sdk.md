# UI SDK for Pi (the card)

The kit's UI SDK is **0.1.0-beta.24** (`kit/vendor/ui-sdk-0.1.0-beta.24/`, Apache-2.0, github.com/vercel-labs/ui): the
interactive parts of a page (inputs, buttons, toggles, selects, dialogs, menus, tabs...) as **web components** with the
keyboard, focus and ARIA done, and an **agent bridge** that lets an AI agent read every component's state and call its
actions. Web Components only: no React, no bundler. `core/` is `@ui-sdk/core` (the behaviors), `web/` is
`@ui-sdk/web` (the `<ui-*>` elements); both are plain ES modules, loaded through an import map.

Look: Basecoat (`cards/basecoat.md`) styles the page. UI SDK renders no styles of its own: put Basecoat's classes on
the native elements inside the `<ui-*>` tags (`<ui-button><button class="btn">`), and server round-trips stay htmx.

## Load it (no build step)

A project gets the folder at `static/ui-sdk/` (web) or `vendor/ui-sdk/` (static). The page needs, in this order:

```html
<link rel="stylesheet" href="/static/ui-sdk/core/dist/layer.css">   <!-- hides parts that are not shown: load it -->
<script type="importmap">
{"imports": {"@ui-sdk/web/agent": "/static/ui-sdk/web/dist/agent.js", "...": "every line of importmap.json, prefixed"}}
</script>
<script type="module" src="/static/ui.mjs"></script>
```

`importmap.json` (in the vendored folder) maps every `@ui-sdk/core/...` and `@ui-sdk/web/...` entry, and the `#dev` /
`#name-check` imports, to its file, relative to the folder: prefix each path with where the page serves the folder.
Use the whole map: the components import many core entries. One import map per page, before any module script.

## Use a ready component

```js
// ui.mjs: the bridge first (agent.mjs runs before the components connect), then one import per component
import './agent.mjs';
import '@ui-sdk/web/field';
import '@ui-sdk/web/input';
import '@ui-sdk/web/button';
```

```html
<ui-field>
  <ui-field-label>Your name</ui-field-label>
  <ui-input><input class="input" name="name"></ui-input>
</ui-field>
<ui-button><button type="submit" class="btn">Greet</button></ui-button>
<ui-toggle><button class="btn" data-variant="outline">Bold</button></ui-toggle>
```

The native element goes **inside** the tag (the console says so when it is missing). Each component's tags, markup,
attributes and events: `web/docs/components/<name>.md`; every tag with its attributes, `.api` methods and events:
`web/custom-elements.json`. Changes fire events (`valuechange` on `<ui-input>`, `detail` = `{ value, reason }`);
the controller is the element's `.api`.

## Turn on the agent bridge

```js
// agent.mjs: create the bridge before the page's components connect
import { createAgent } from '@ui-sdk/web/agent';
window.uiAgent = createAgent();
```

```js
uiAgent.snapshot();   // [{ref:"c2", component:"input", label:"Your name", value:"", actions:["setValue","clear"]},
                      //  {ref:"c3", component:"button", label:"Greet", actions:["press"]}]
                      // a <ui-toggle> lists ["setPressed"], a primitive the actions its `agent` key names
await uiAgent.act({ steps: [{ ref: 'Your name', action: 'setValue', args: ['Ada'] }, { ref: 'Greet', action: 'press' }] });
// -> { ok: true, steps: [...], values: {"c2 Your name": "Ada"} }
```

Rules (from `core/skills/ui-sdk/references/agent-ready.md`):
1. Only UI SDK parts are seen: a bare `<button>` or `<input>` is invisible to the agent. Wrap them (`<ui-button>`,
   `<ui-field>` + `<ui-input>`).
2. Every control has a name (its label part, its text or `aria-label`), unique on the page: steps find it by label.
3. App state follows the components' change events, not click/keydown handlers (the agent calls the API, not keys).
4. `data-agent-confirm="<what it does>"` on anything an agent must not do alone (delete, pay, send), with an `allow`
   callback in `createAgent({ allow })`; `data-agent-secret` on a value an agent may fill but never read;
   `data-agent-hidden` on what it must not see.
5. Test it: the e2e test reads `window.uiAgent.snapshot()` and runs one `act` (see the agentbox starters).

## Define a primitive (a component UI SDK does not ship)

```js
import { definePrimitive } from '@ui-sdk/core';
import { createParts } from '@ui-sdk/web';

const muteButton = definePrimitive({
  name: 'mute-button',
  state: () => ({ muted: false }),
  api: (context) => ({ toggle: () => context.store.set({ muted: !context.store.get().muted }) }),
  slots: (slot) => ({ root: slot({ attrs: (state) => ({ type: 'button', 'aria-pressed': String(state.muted) }), press: ({ api }) => api.toggle() }) }),
  agent: { actions: ['toggle'] },   // what an agent may call
});
createParts(muteButton, { root: { tag: 'ui-mute-button' } });
```

Before writing one, check the component list (`web/docs/components.md`): a `div` with `role="listbox"`, `"menu"`,
`"dialog"`, `"tablist"`, `"switch"`... next to UI SDK is almost always a component it already ships.
How to build one: `core/skills/ui-sdk/references/create-component.md`, then `web/docs/custom-parts.md` and the
headings of `web/docs/core.md` (large: search it, do not read it whole).

## The vendored guides (read these, not the compiled `dist/` files)

- `core/skills/ui-sdk/SKILL.md`: the workflow; `references/build-interface.md`, `create-component.md`,
  `agent-ready.md`, `web-components.md`, `testing.md`, `styles.md`, `patterns.md`.
- `web/docs/llms.txt`: the index of the web components docs; `web/docs/agents.md` (the bridge, permissions,
  WebMCP with `registerTools`), `web/docs/components/*.md`, `web/docs/forms.md`, `web/docs/popups.md`.
- Not vendored: the React, Vue, Svelte and Solid adapters, and the `browser/` CDN bundle (it has no agent bridge).
