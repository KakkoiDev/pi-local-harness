# ui-sdk web components

> Every component in @ui-sdk/web in one file: how to load them, the rules they share, and each component's composition, attributes and events.

This file is the context an agent needs to build a page with ui-sdk's web components. Each component links to its page, which has its examples, styling hooks and controller. Read a page when you need more than what's here. It's generated from the docs, for this release.

## Load Them

A page with no build step loads `web.js` with a module script and links `web.css`, both from this package's `browser` folder. `web.js` defines each component the first time its tags appear, so write the tags and leave out the imports that only define them, like `import "@ui-sdk/web/popover"`. `web.css` gives every component its default look.

When a page imports a function, like `toast` from `@ui-sdk/web/toast`, load it from that component's file beside `web.js`, like `browser/web/toast.js`. `createParts` and every behavior in `@ui-sdk/core` come from `browser/web/core.js`.

## How They Work

- **Parts.** Nest a component's parts as its composition shows. A part finds its root by looking up the DOM, so your own layout elements can sit between them. A part outside its root names it with `for="id"`.
- **Native elements.** A `button`, `input` or `textarea` in a composition is your own native element inside the part, like `<ui-dialog-trigger><button>Open</button></ui-dialog-trigger>`. Put classes, `type` and `aria-label` on it. To bind another part to an element of yours, like a menu item to a link, add `as-child` and put the element inside.
- **Attributes.** Below, an attribute with no type is a boolean, and `= value` is its default. Write a boolean to turn it on. One that's on by default, like `loop`, turns off with `"false"`. `disabled` and `required` are on whenever they're written, like on native controls. A list is comma-separated, like `default-value="bold,italic"`. The starting state is `default-value`, `default-open`, `default-checked` or `default-pressed`.
- **Properties.** Options are properties too, in camel case, and state is live on the element as `value`, `open`, `checked` or `pressed`. Setting one fires no event. What an attribute can't hold, like a list's `items`, is a property only. Set properties once the element is defined, after `await customElements.whenDefined("ui-select")`.
- **Events.** A change fires a lowercase event, like `openchange` or `valuechange`, on the element whose state changed. Events don't bubble, so listen on that element, or on a container with `{ capture: true }`. `event.detail` has the `value`, the `reason`, the `event` behind it and its `source`, and `event.preventDefault()` cancels the change.
- **Popups.** Popovers, menus, selects and dialogs open in the browser's top layer, where you wrote them, with no portal. Place their content with `side`, `align`, `side-offset` and `align-offset`. `dismissible="false"` on the root keeps Escape and outside presses from closing one. Keep popups outside clickable cards and links.
- **Forms.** Give a control a `name` to submit its value. `required`, `disabled`, `read-only` and `form` follow native conventions, and `ui-field` connects a control to its label, description and error.
- **From code.** A root you can drive from code has an `api` property, like `document.querySelector("ui-dialog").api.open()`. Its page lists the methods under Controller. `debug` on a root logs every change to the console.

## Style Them

`web.css` styles each element by its `data-slot`, like `[data-slot="dialog-content"]`, in a cascade layer named `ui-sdk`, so your own styles win over it. State shows as data attributes, like `data-open`, `data-closed`, `data-disabled`, `data-pressed` and `data-side="top"`. A popup has `data-starting-style` while it opens and `data-ending-style` while it closes, to transition from.

Change the look with its tokens: `--ui-background`, `--ui-foreground`, `--ui-muted`, `--ui-muted-foreground`, `--ui-border`, `--ui-input`, `--ui-primary`, `--ui-primary-foreground`, `--ui-destructive`, `--ui-ring`, `--ui-ring-border`, `--ui-overlay`, `--ui-shadow`, `--ui-radius`, `--ui-spacing`, `--ui-font-size`, `--ui-line-height`, `--ui-font-sans`, `--ui-font-mono`, `--ui-icon-chevron`, `--ui-icon-check`, `--ui-icon-minus`, `--ui-icon-plus`, `--ui-icon-x`, `--ui-icon-eye`, `--ui-icon-eye-off`, `--ui-icon-calendar`, `--ui-icon-pipette`, `--ui-icon-star`. Each color is a `light-dark()` pair, so it follows the page's `color-scheme`. A button inside `<ui-button>` or a trigger takes `data-variant="solid"` or `data-variant="destructive"`.

## Components

Each component has its composition, then every element that takes attributes, properties or events. `for` on a part, `as-child` on a part that doesn't wrap a native element, and `debug`, `api` and `controller` on a root are left out.

### [Accordion](./components/accordion.md)

Show and hide sections of content from their headings.

```text
ui-accordion
├── ui-accordion-item
│   ├── ui-accordion-header
│   │   └── h3
│   │       └── ui-accordion-trigger
│   │           └── button
│   └── ui-accordion-panel
└── ui-accordion-item
    ├── ui-accordion-header
    │   └── h3
    │       └── ui-accordion-trigger
    │           └── button
    └── ui-accordion-panel
```

Give every item a unique `value`. Put its trigger inside a heading, then add the panel it opens. The accordion's value is always an array of open item values, even when only one can be open.

The header wraps your heading and the trigger wraps your button. Use a heading level that fits the surrounding document. Tab moves between triggers; Enter or Space opens and closes their panels. Arrow keys, Home and End do nothing here: the APG removed them from the pattern, and a screen reader’s heading navigation already reaches each trigger.

- `<ui-accordion>`: `value: string`, `default-value: string`, `multiple`, `collapsible = true`, `disabled`, `keep-mounted`, `hidden-until-found`. Events: `valuechange`.
- `<ui-accordion-item>`: `value: string`, `disabled`. Events: `openchange`, `openchangecomplete`.
- `<ui-accordion-trigger>`: `disabled`.
- `<ui-accordion-panel>`: `keep-mounted`, `hidden-until-found`.

### [Alert Dialog](./components/alert-dialog.md)

Ask someone to confirm an action before you continue.

```text
ui-alert-dialog
├── ui-alert-dialog-trigger
│   └── button
├── ui-alert-dialog-backdrop
└── ui-alert-dialog-content
    ├── ui-alert-dialog-title
    ├── ui-alert-dialog-description
    ├── ui-alert-dialog-close
    │   └── button
    └── ui-alert-dialog-close
        └── button
```

Put the question in `ui-alert-dialog-title`, explain what happens in `ui-alert-dialog-description`, and wrap each answer's native button in `ui-alert-dialog-close`. Add `ui-alert-dialog-backdrop` to dim the page. Give the content and backdrop `hidden` to keep them hidden before the elements upgrade.

A Close part reports its `value` when it closes. `value="confirm"` is the agreeing answer that the [confirm helper](./components/alert-dialog.md#confirm) recognizes.

- `<ui-alert-dialog>`: `container: string`, `open`, `default-open`, `dismissible = true`, `persistent-elements: string`, `pending-announcement: string = "Loading"`. Events: `openchangecomplete`, `dismissattempt`, `openchange`, `payloadchange`.
- `<ui-alert-dialog-trigger>`: `disabled`, `focusable-when-disabled`, `shortcut: string`. Properties: `payload`.
- `<ui-alert-dialog-close>`: `value: string`. Events: `action`.
- `<ui-alert-dialog-shortcut>`: `shortcut: string`.
- `<ui-alert-dialog-content>`: `container: string`, `initial-focus: "none" | string | "auto" | "content" = "auto"`, `final-focus: "none" | string | "trigger" = "trigger"`, `keep-mounted`, `inline`.

### [Autocomplete](./components/autocomplete.md)

Suggest text while someone types, without limiting what they can enter.

```text
ui-autocomplete
├── ui-autocomplete-label
├── ui-autocomplete-input
│   └── input
└── ui-autocomplete-content
    ├── ui-autocomplete-empty
    └── ui-autocomplete-list
        ├── ui-autocomplete-item
        └── ui-autocomplete-item
```

Name the input, then put suggestions in a list inside the popup. `ui-autocomplete-input` wraps a native input. Each suggestion needs a unique value.

- `<ui-autocomplete>`: `container: string`, `value: string`, `default-value: string`, `open`, `default-open`, `filter: false | "startsWith" | "contains" | "fuzzy" = "contains"`, `inline-complete`, `auto-highlight`, `open-on-focus`, `submit-on-select`, `status: "error" | "idle" | "loading" = "idle"`, `loop = true`, `modal: boolean | "pointer"`, `presentation: "popover" | "sheet" | "auto" = "popover"`, `disabled`, `read-only`, `required`, `name: string`, `form: string`, `dismissible = true`. Properties: `items`, `emptyItems`, `announcement`. Events: `valuechange`, `openchange`, `openchangecomplete`, `submit`, `highlight`, `loadmore`, `dismissattempt`.
- `<ui-autocomplete-clear>`: `keep-mounted`.
- `<ui-autocomplete-content>`: `side: "top" | "bottom" | "left" | "right" | "start" | "end" | "inline-start" | "inline-end" = "bottom"`, `align: "center" | "start" | "end" = "start"`, `side-offset: number = 4`, `align-offset: number = 0`, `collision-padding: number = 8`, `arrow-padding: number = 6`, `container: string`, `anchor: string`, `keep-mounted`.
- `<ui-autocomplete-item>`: `value: string`, `label: string`, `keywords: string`, `disabled`, `index: number`.
- `<ui-autocomplete-item-icon>`: `mirror`.

### [Avatar](./components/avatar.md)

Show an image with a fallback while it loads or if it fails.

```text
ui-avatar
├── img
└── ui-avatar-fallback
```

- `ui-avatar` shares the image's loading state with its parts.
- A direct-child `img` supplies the image. There is no image custom element.
- `ui-avatar-fallback` shows when no image is loaded.

The image is a real `img`, including in server markup. The browser can start fetching it before the elements upgrade. The fallback stays visible until the image loads; if loading fails, the fallback remains.

- `<ui-avatar>`: Events: `loadingstatuschange`.
- `<ui-avatar-fallback>`: `delay: number = 0`.

### [Button](./components/button.md)

Run an action, show that it's working, and keep it reachable when disabled.

```html
<ui-button><button>Save</button></ui-button>
```

- `<ui-button>`: `disabled`, `focusable-when-disabled`, `pending-announcement: string = "Loading"`.

### [Calendar](./components/calendar.md)

Choose one date, several dates, or a range from a month grid.

```text
ui-calendar
├── ui-calendar-previous
│   └── button
├── ui-calendar-heading
├── ui-calendar-next
│   └── button
└── ui-calendar-grid
    ├── ui-calendar-weekdays
    │   └── template
    │       └── ui-calendar-weekday
    └── ui-calendar-weeks
        └── template
            └── ui-calendar-day
```

The heading names the displayed month. Previous and Next change it, and a grid holds its weekday headers and dates. Templates inside the weekdays and weeks are copied for each header and date.

An empty `ui-calendar` renders the default structure, and an empty `ui-calendar-grid` renders its headers and weeks. Write the parts out to add your classes and content. Each grid is named by its month and has the `grid` role.

- `<ui-calendar>`: `mode: "multiple" | "single" | "range" = "single"`, `value: string`, `default-value: string`, `month: string`, `default-month: string`, `min: string`, `max: string`, `unavailable: string`, `disabled`, `read-only`, `deselectable`, `months: number = 1`, `page-by: "month" | "page" = "month"`, `locale: string`, `week-starts-on: number`, `weekday-format: "narrow" | "short" | "long" | "two-letter" = "short"`, `month-format: "narrow" | "short" | "long" = "long"`, `fixed-weeks`, `show-outside-days = true`, `today: string`, `time-zone: string`, `min-days: number`, `max-days: number`, `allow-unavailable`. Events: `valuechange`, `monthchange`, `focusedchange`, `anchorchange`.
- `<ui-calendar-grid>`: `offset: number = 0`.
- `<ui-calendar-weekday>`: `index: number`.
- `<ui-calendar-day>`: `value: string`.

### [Carousel](./components/carousel.md)

Page through slides with native scrolling, keyboard controls, and optional rotation.

```text
ui-carousel
├── ui-carousel-viewport
│   └── ui-carousel-content
│       ├── ui-carousel-item
│       └── ui-carousel-item
├── ui-carousel-previous
│   └── button
└── ui-carousel-next
    └── button
```

Put the slides inside a viewport, then add the controls you need.

The viewport is the scrolling window, and the content is the row of slides inside it, a flex row (a column when vertical). Name the carousel with `aria-label`, like "Featured products". Previous, Next, the indicators and the play toggle wrap your own `<button>`: give it text, or an `aria-label` when it holds an icon.

- `<ui-carousel>`: `page: number`, `default-page: number = 1`, `playing`, `default-playing`, `interval: number = 5000`, `orientation: "horizontal" | "vertical" = "horizontal"`, `align: "center" | "start" | "end" = "start"`, `slides-per-page: number | "auto" = 1`, `loop`, `skip-snaps`, `drag-free`, `drag = true`, `disabled`. Events: `pagechange`, `pagechangecomplete`, `playingchange`.
- `<ui-carousel-indicator>`: `page: number`.

### [Checkbox](./components/checkbox.md)

Choose one or more options, individually or as a group.

```text
ui-checkbox
└── ui-checkbox-indicator
```

Wrap the checkbox and its text in a label. The indicator shows while the checkbox is checked or mixed.

- `<ui-checkbox>`: `checked: boolean | "indeterminate"`, `default-checked: boolean | "indeterminate"`, `disabled`, `read-only`, `required`, `name: string`, `value: string = "on"`, `form: string`, `parent`. Events: `checkedchange`.
- `<ui-checkbox-indicator>`: `keep-mounted`.
- `<ui-checkbox-group>`: `value: string`, `default-value: string`, `all-values: string`, `disabled`, `read-only`, `required`, `name: string`, `form: string`. Events: `valuechange`.

### [Collapsible](./components/collapsible.md)

Show and hide a panel, preserve its contents, and animate its height.

```text
ui-collapsible
├── ui-collapsible-trigger
│   └── button
└── ui-collapsible-panel
```

The trigger wraps your own native button, and the root and panel are block elements. Put other content around them, like a heading or a summary that always shows.

- `<ui-collapsible>`: `open`, `default-open`, `disabled`. Events: `openchange`, `openchangecomplete`.
- `<ui-collapsible-panel>`: `keep-mounted`, `hidden-until-found`.

### [Color Picker](./components/color-picker.md)

Choose a color by dragging across an area and along sliders, typing any CSS color, or picking a preset.

```text
ui-color-picker
├── ui-color-picker-area
│   ├── ui-color-picker-area-canvas
│   └── ui-color-picker-area-thumb
├── ui-color-picker-slider
│   └── ui-color-picker-slider-thumb
├── ui-color-picker-slider
│   └── ui-color-picker-slider-thumb
├── ui-color-picker-swatch
├── ui-color-picker-input
├── ui-color-picker-channel-input
├── ui-color-picker-eye-dropper
└── ui-color-picker-swatches
    ├── ui-color-picker-swatch-item
    └── ui-color-picker-swatch-item
```

Every part is optional, so use the ones your picker needs.

- **ui-color-picker** holds the value and is a group around the parts.
- **ui-color-picker-area** edits two channels, like saturation across and brightness up. A press moves the thumb there and starts a drag. Its background is `--color-area-background`, so give it a size and that background.
- **ui-color-picker-area-canvas** paints the area pixel by pixel, for channels no gradient can draw, like OKLCH's chroma and lightness.
- **ui-color-picker-area-thumb** shows where the color sits in the area. It's a slider that screen readers hear as both channels.
- **ui-color-picker-slider** edits one `channel`, like `hue` or `alpha`, drawn by `--color-slider-background`.
- **ui-color-picker-slider-thumb** shows where the channel sits along its slider.
- **ui-color-picker-swatch** shows the color, named for screen readers, like "vivid blue".
- **ui-color-picker-input** wraps an `<input>`, which reads any CSS color when you press Enter or leave it. Text that isn't a color goes back to the value.
- **ui-color-picker-channel-input** edits one `channel` as a number, in the units people read it in, like 0 to 255 for red.
- **ui-color-picker-eye-dropper** picks a color from anywhere on the screen, where the browser can.
- **ui-color-picker-swatches** and **ui-color-picker-swatch-item** are a list of preset colors.

Each part writes the color as `--color-picker-color`, so a thumb or a swatch fills itself with `background: var(--color-picker-color)`. The picker is form-associated, so it submits its value like a native input. The inputs, the canvas, the eye dropper and preset items use the `<input>`, `<canvas>` or `<button>` you put inside them, or make one.

- `<ui-color-picker>`: `value: string`, `default-value: string`, `space: "hsv" | "hsl" | "srgb" | "oklch" = "hsv"`, `format: "hsl" | "srgb" | "oklch" | "srgb-linear" | "display-p3" | "hwb" | "lab" | "lch" | "oklab" | "xyz-d65" | "xyz-d50" | "hex"`, `gamut: false | "srgb" | "p3" = "srgb"`, `disabled`, `read-only`, `required`, `name: string`, `form: string`. Events: `valuechange`, `valuecommit`.
- `<ui-color-picker-area>`: `x: "alpha" | "hue" | "saturation" | "brightness" | "lightness" | "chroma" | "red" | "green" | "blue"`, `y: "alpha" | "hue" | "saturation" | "brightness" | "lightness" | "chroma" | "red" | "green" | "blue"`.
- `<ui-color-picker-slider>`: `channel: "alpha" | "hue" | "saturation" | "brightness" | "lightness" | "chroma" | "red" | "green" | "blue"`, `orientation: "horizontal" | "vertical" = "horizontal"`.
- `<ui-color-picker-channel-input>`: `channel: "alpha" | "hue" | "saturation" | "brightness" | "lightness" | "chroma" | "red" | "green" | "blue"`.
- `<ui-color-picker-swatch-item>`: `value: string`.

### [Combobox](./components/combobox.md)

Search a list of options and choose one or several values.

```text
ui-combobox
├── ui-combobox-label
├── ui-combobox-input
│   └── input
└── ui-combobox-content
    └── ui-combobox-list
        ├── ui-combobox-item
        └── ui-combobox-item
```

Name the input, give each option a unique value, and put the options in a list inside the popup. `ui-combobox-input` wraps a native input. The label names the input; choosing an option puts its label in the input.

- `<ui-combobox>`: `container: string`, `value: string`, `default-value: string`, `query: string`, `default-query: string`, `open`, `default-open`, `multiple`, `max-selected: number`, `pending-announcement: string = "Loading"`, `filter: false | "startsWith" | "contains" = "contains"`, `auto-highlight: boolean | "always" | "selected"`, `keep-query`, `allow-custom-value`, `status: "error" | "idle" | "loading" = "idle"`, `loop = true`, `modal: boolean | "pointer"`, `presentation: "popover" | "sheet" | "auto" = "popover"`, `disabled`, `read-only`, `required`, `name: string`, `form: string`, `dismissible = true`. Properties: `items`, `emptyItems`, `itemToValue`, `itemToLabel`, `isItemEqualToValue`, `announcement`. Events: `querychange`, `openchange`, `openchangecomplete`, `highlight`, `loadmore`, `dismissattempt`, `valuechange`.
- `<ui-combobox-clear>`: `keep-mounted`.
- `<ui-combobox-content>`: `side: "top" | "bottom" | "left" | "right" | "start" | "end" | "inline-start" | "inline-end" = "bottom"`, `align: "center" | "start" | "end" = "start"`, `side-offset: number = 4`, `align-offset: number = 0`, `collision-padding: number = 8`, `arrow-padding: number = 6`, `container: string`, `anchor: string`, `keep-mounted`.
- `<ui-combobox-item>`: `label: string`, `keywords: string`, `disabled`, `index: number`, `value: string`.
- `<ui-combobox-item-indicator>`: `keep-mounted`.
- `<ui-combobox-item-icon>`: `mirror`.
- `<ui-combobox-create>`: `min-length: number = 1`.
- `<ui-combobox-chip>`: `value: string`.

### [Command](./components/command.md)

Search commands, run actions, and open pages of more choices.

```text
ui-command
├── ui-command-input
│   └── input
├── ui-command-empty
└── ui-command-list
    ├── ui-command-item
    └── ui-command-item
```

Give the input an accessible name and each command a unique value. `ui-command-input` wraps a native input. Keep empty and status messages outside the list, which holds commands and groups. The `action` event reports the value of the command that ran in `event.detail.value`; use it to perform the action.

Use `ui-command-group` and `ui-command-group-label` to name related commands, with a `ui-command-separator` between groups. Groups and separators disappear when filtering leaves them empty.

- `<ui-command>`: `value: string`, `default-value: string`, `query: string`, `default-query: string`, `pages: string`, `default-pages: string`, `pending-announcement: string = "Loading"`, `filter: false | "startsWith" | "contains" | "fuzzy" = "fuzzy"`, `auto-highlight = true`, `loop = true`, `status: "error" | "idle" | "loading" = "idle"`. Properties: `items`, `emptyItems`, `announcement`. Events: `valuechange`, `querychange`, `pageschange`, `action`, `loadmore`.
- `<ui-command-item>`: `value: string`, `label: string`, `keywords: string`, `disabled`, `shortcut: string`, `page: string`, `index: number`. Events: `select`.
- `<ui-command-shortcut>`: `shortcut: string`.
- `<ui-command-page>`: `value: string`.
- `<ui-command-item-icon>`: `mirror`.

### [Date Input](./components/date-input.md)

Type a date one part at a time, in the order your user's language writes it.

```text
ui-date-input
├── ui-date-input-segment
│   └── input
└── ui-date-input-segment
```

`<ui-date-input>` renders a group with one `<ui-date-input-segment>` for each part of the date: month, day and year in English, day, month and year in German. Each segment you type in holds an `<input>`. The slashes or dots between them are segments too, as plain text. The input renders its segments for you; give it a `<template>` only to change them, as in [Custom Rendering](./components/date-input.md#custom-rendering).

- `<ui-date-input>`: `value: string`, `default-value: string`, `granularity: "day" | "hour" | "minute" | "second" = "day"`, `hour-cycle: number`, `min: string`, `max: string`, `unavailable: string`, `locale: string`, `disabled`, `read-only`, `required`, `name: string`, `form: string`. Events: `valuechange`.
- `<ui-date-input-segment>`: Properties: `segment`.

### [Date Picker](./components/date-picker.md)

Type a date or choose one from a calendar, with support for ranges and forms.

```text
ui-date-picker
├── ui-date-picker-input
│   └── input
├── ui-date-picker-trigger
│   └── button
├── ui-date-picker-hint
└── ui-date-picker-content
```

The input accepts a date, the trigger opens the calendar, and the hint describes the expected format. An empty content part renders a calendar for you.

Every Calendar part also works inside `ui-date-picker-content` and is defined by the Date Picker import. Write those parts out when you need to add styles, change the layout, or include custom day content.

An empty `ui-date-picker` renders the input, trigger, and calendar too. In range mode, it renders an input for each end. An input element wraps your native `<input>` or creates one. The trigger, Clear, and presets wrap a `<button>` or create one around their content.

- `<ui-date-picker>`: `month: string`, `default-month: string`, `min: string`, `max: string`, `unavailable: string`, `disabled`, `read-only`, `months: number = 1`, `page-by: "month" | "page" = "month"`, `locale: string`, `week-starts-on: number`, `weekday-format: "narrow" | "short" | "long" | "two-letter" = "short"`, `month-format: "narrow" | "short" | "long" = "long"`, `fixed-weeks`, `show-outside-days = true`, `today: string`, `time-zone: string`, `min-days: number`, `max-days: number`, `allow-unavailable`, `container: string`, `mode: "single" | "range" = "single"`, `value: string`, `default-value: string`, `open`, `default-open`, `close-on-select = true`, `presentation: "popover" | "sheet" | "auto" = "popover"`, `name: string`, `start-name: string`, `end-name: string`, `form: string`, `required`, `dismissible = true`. Events: `valuechange`, `monthchange`, `openchange`, `openchangecomplete`, `dismissattempt`.
- `<ui-date-picker-input>`: `end`.
- `<ui-date-picker-content>`: `side: "top" | "bottom" | "left" | "right" | "start" | "end" | "inline-start" | "inline-end" = "bottom"`, `align: "center" | "start" | "end" = "start"`, `side-offset: number = 4`, `align-offset: number = 0`, `collision-padding: number = 8`, `arrow-padding: number = 6`, `container: string`, `anchor: string`, `final-focus: "none" | string | "trigger" = "trigger"`, `keep-mounted`.
- `<ui-date-picker-preset>`: `value: string`.

### [Dialog](./components/dialog.md)

Open a focused task over the page.

```text
ui-dialog
├── ui-dialog-trigger
│   └── button
├── ui-dialog-backdrop
└── ui-dialog-content
    ├── ui-dialog-title
    ├── ui-dialog-description
    └── ui-dialog-close
        └── button
```

The title names the dialog; the description gives it context. A dialog can have several Close parts, each wrapping its own native button. Give an icon-only close button an accessible name, as the first example does. Give the content and backdrop `hidden` to keep them hidden before the elements upgrade.

The backdrop is optional. Without one, style the content’s `::backdrop`. For a question that requires an explicit answer, use Alert Dialog.

- `<ui-dialog>`: `container: string`, `open`, `default-open`, `dismissible = true`, `persistent-elements: string`, `pending-announcement: string = "Loading"`, `modal: boolean | "trap-focus" = true`, `close-on-outside-press = true`, `presentation: "dialog" | "sheet" | "auto" = "dialog"`. Events: `openchangecomplete`, `dismissattempt`, `openchange`, `payloadchange`.
- `<ui-dialog-trigger>`: `disabled`, `focusable-when-disabled`, `shortcut: string`. Properties: `payload`.
- `<ui-dialog-close>`: `value: string`. Events: `action`.
- `<ui-dialog-shortcut>`: `shortcut: string`.
- `<ui-dialog-content>`: `container: string`, `initial-focus: "none" | string | "auto" | "content" = "auto"`, `final-focus: "none" | string | "trigger" = "trigger"`, `keep-mounted`, `inline`.

### [Drawer](./components/drawer.md)

A sheet you can open, drag, and resize from an edge of the screen.

```text
ui-drawer
├── ui-drawer-trigger
│   └── button
├── ui-drawer-backdrop
└── ui-drawer-content
    ├── ui-drawer-title
    ├── ui-drawer-description
    └── ui-drawer-close
        └── button
```

The content is the sheet. The drawer positions it inside a full-screen viewport and moves it with `translate`. Give it a size, a surface, and corners; leave positioning and translation to the drawer. Give the backdrop a color, such as `bg-black/30`; the drawer manages its opacity. Give the content and backdrop `hidden` to keep them hidden before the elements upgrade.

- `<ui-drawer>`: `container: string`, `open`, `default-open`, `dismissible = true`, `persistent-elements: string`, `pending-announcement: string = "Loading"`, `modal: boolean | "trap-focus" = true`, `close-on-outside-press = true`, `snap-points: string`, `` snap-point: number | "content" | `${number}px` | `${number}rem` | `${number}%` ``, `` default-snap-point: number | "content" | `${number}px` | `${number}rem` | `${number}%` ``, `side: "top" | "bottom" | "left" | "right" | "start" | "end" | "inline-start" | "inline-end" = "bottom"`, `` modal-above: number | "content" | `${number}px` | `${number}rem` | `${number}%` ``, `driver: "pointer" | "auto" | "scroll-snap" = "auto"`, `expand-on-scroll = true`, `theme-color`, `prevent-edge-swipe`. Properties: `physics`. Events: `openchangecomplete`, `openchange`, `payloadchange`, `dismissattempt`, `snappointchange`.
- `<ui-drawer-trigger>`: `disabled`, `focusable-when-disabled`, `shortcut: string`. Properties: `payload`.
- `<ui-drawer-close>`: `value: string`. Events: `action`.
- `<ui-drawer-shortcut>`: `shortcut: string`.
- `<ui-drawer-content>`: `container: string`, `initial-focus: "none" | string | "auto" | "content" = "auto"`, `final-focus: "none" | string | "trigger" = "trigger"`, `keep-mounted`.
- `<ui-drawer-outlet>`: Properties: `keyframes`.

### [Field](./components/field.md)

Connect a form control to its label, description, and validation errors.

```text
ui-field
├── ui-field-label
├── ui-input
├── ui-field-description
└── ui-field-error
```

- `<ui-field>`: `name: string`, `disabled`, `invalid`.
- `<ui-field-error>`: `match: boolean | "valueMissing" | "rangeUnderflow" | "rangeOverflow" | "badInput" | "customError" | "typeMismatch" | "patternMismatch" | "tooLong" | "tooShort" | "stepMismatch"`.
- `<ui-field-set>`: `disabled`.

### [File Input](./components/file-input.md)

Choose, drop, or paste files, validate them, and submit them with a form.

```text
ui-file-input
├── ui-file-input-trigger
│   └── button
├── ui-file-input-dropzone
└── ui-file-input-list
    └── template
        └── ui-file-input-item
            └── ui-file-input-item-remove
                └── button
```

The trigger wraps a native button that opens the system file picker. The drop zone takes files that are dropped on it or pasted while focus is inside it; keep a trigger beside it for people using a keyboard. The list copies the item in its `<template>` once for each file, and an item's `file` property holds its file; elements in the item with `data-file="name"`, `"size"`, `"type"` or `"path"` show that about the file. A remove button wraps a native button that removes its item's file.

- `<ui-file-input>`: `accept: string`, `max-files: number`, `max-size: number`, `min-size: number`, `multiple`, `directory`, `capture: boolean | "user" | "environment"`, `name: string`, `form: string`, `required`, `disabled`. Properties: `value`, `validate`, `defaultValue`, `announcement`. Events: `valuechange`, `reject`.
- `<ui-file-input-dropzone>`: `target: "document" | "element" = "element"`, `paste-target: string`.
- `<ui-file-input-item>`: Properties: `file`.

### [Hover Card](./components/hover-card.md)

Preview a link on hover or keyboard focus while keeping its normal navigation.

```text
ui-hover-card
├── ui-hover-card-trigger
│   └── a
└── ui-hover-card-content
    └── ui-hover-card-arrow
```

The trigger wraps your own link (an `<a>`, so give it an `href`), and pressing it follows the link. The content is the preview, and the arrow is optional.

The card only adds a preview for people who pause on the link: everything in it should be reachable from the page the link goes to, since touch and screen reader users may never open it. For a tip on a button, use a Tooltip. For content that opens with a press, use a Popover.

- `<ui-hover-card>`: `container: string`, `open`, `default-open`, `delay: number = 600`, `close-delay: number = 300`, `disabled`. Events: `openchange`, `openchangecomplete`, `payloadchange`.
- `<ui-hover-card-trigger>`: Properties: `payload`.
- `<ui-hover-card-content>`: `side: "top" | "bottom" | "left" | "right" | "start" | "end" | "inline-start" | "inline-end" = "bottom"`, `align: "center" | "start" | "end" = "center"`, `side-offset: number = 4`, `align-offset: number = 0`, `collision-padding: number = 8`, `container: string`, `arrow-padding: number = 6`, `anchor: string`, `keep-mounted`.

### [Image Cropper](./components/image-cropper.md)

Choose the part of an image to keep by moving and resizing a selection, or by panning and zooming the image under it.

```text
ui-image-cropper
├── ui-image-cropper-viewport
│   ├── ui-image-cropper-image
│   ├── ui-image-cropper-selection
│   │   └── ui-image-cropper-grid
│   └── ui-image-cropper-handle
├── ui-image-cropper-zoom
├── ui-image-cropper-rotate
└── ui-image-cropper-flip
```

- **ui-image-cropper** holds the crop and the image's `src`, and is a group around the parts.
- **ui-image-cropper-viewport** is the area the image shows in. Give it a size, and its padding keeps the image off its edges.
- **ui-image-cropper-image** wraps your `<img>`, with its `alt`, and turns and flips it.
- **ui-image-cropper-selection** shows the crop over the image. It's a slider you drag or move with the arrow keys.
- **ui-image-cropper-grid** draws lines across the selection, in thirds, for you to style.
- **ui-image-cropper-handle** resizes the selection from one edge or corner, its `position`, like `"se"` for the bottom right. It goes beside the selection, not inside it, and sits on its edge or corner.
- **ui-image-cropper-zoom** wraps a range input from 1, the largest crop, to `max-zoom`.
- **ui-image-cropper-rotate** turns the image a quarter clockwise.
- **ui-image-cropper-flip** mirrors the image left to right, or top to bottom with `direction="vertical"`.

The viewport, image and selection are needed. The rest are optional. The zoom, rotate and flip use the `<input>` or `<button>` you put inside them, or make one.

- `<ui-image-cropper>`: `src: string`, `mode: "frame" | "box" = "box"`, `aspect-ratio: number`, `shape: "circle" | "rectangle" = "rectangle"`, `min-width: number = 1`, `min-height: number = 1`, `max-zoom: number = 10`, `disabled`. Properties: `crop`, `defaultCrop`. Events: `cropchange`, `cropcommit`.
- `<ui-image-cropper-handle>`: `position: "s" | "e" | "n" | "w" | "ne" | "nw" | "se" | "sw"`.
- `<ui-image-cropper-flip>`: `direction: "horizontal" | "vertical" = "horizontal"`.

### [Input](./components/input.md)

Enter text, add a clear button, and connect the value to your form or state.

```text
ui-input
└── input

ui-input-group
├── ui-input
│   └── input
└── ui-input-clear
    └── button
```

`<ui-input>` wraps your own `<input>`, so put its type, placeholder, autocomplete and other native attributes on the input. `<ui-input-group>` holds text or buttons around it, and `<ui-input-clear>` wraps a button that empties it.

- `<ui-input>`: `value: string`, `default-value: string`. Events: `valuechange`.

### [Label](./components/label.md)

Name any control with a label, and let a press on the label reach it.

```html
<ui-label for="plan">Plan</ui-label>
<ui-radio-group id="plan" default-value="pro">
  <ui-radio value="free">Free</ui-radio>
  <ui-radio value="pro">Pro</ui-radio>
</ui-radio-group>
```

### [Listbox](./components/listbox.md)

Choose one or several options from an always-visible list.

```text
ui-listbox
├── ui-listbox-item
│   └── ui-listbox-item-indicator
└── ui-listbox-item
    └── ui-listbox-item-indicator
```

Give the list an accessible name and each option a unique value. `ui-listbox-item-indicator` shows its content when that option is selected.

You can also name the list with a Field label or `aria-labelledby`. Keep buttons, search fields, and empty messages outside the list: its contents should be options, groups, and separators.

- `<ui-listbox>`: `value: string`, `default-value: string`, `multiple`, `activation: "automatic" | "manual" = "automatic"`, `deselectable`, `orientation: "horizontal" | "vertical" = "vertical"`, `loop = true`, `virtual-focus`, `keep-in-view = true`, `disabled`, `read-only`, `required`, `name: string`, `form: string`. Properties: `items`, `itemToValue`, `isItemEqualToValue`. Events: `highlight`, `valuechange`.
- `<ui-listbox-item>`: `value: string`, `label: string`, `disabled`, `index: number`.
- `<ui-listbox-item-indicator>`: `keep-mounted`.
- `<ui-listbox-item-icon>`: `mirror`.

### [Menu](./components/menu.md)

Choose actions and settings from a button or a context menu.

```text
ui-menu
├── ui-menu-trigger
│   └── button
└── ui-menu-content
    ├── ui-menu-item
    └── ui-menu-item
```

Give items a `value` and handle the menu’s `action` event to run the selected command. A Group and GroupLabel can organize related actions; a Separator divides them without becoming a focus stop.

Pass a promise to `event.detail.waitUntil()` in the menu’s `action` listener or an item’s `select` listener to keep the item pending. It gets `data-pending`, `aria-busy` and `aria-disabled`, the menu stays open, and choosing it again does nothing until the promise settles. The menu closes once it resolves. A rejection keeps it open and puts the reason in the item’s `error` state until the next try. After a second, screen readers hear the `pending-announcement` attribute, “Loading” by default.

- `<ui-menu>`: `container: string`, `open`, `default-open`, `pending-announcement: string = "Loading"`, `item-shortcuts = true`, `loop = true`, `delay: number = 100`, `presentation: "popover" | "sheet" | "auto" = "popover"`, `modal: boolean | "pointer" = "pointer"`, `dismissible = true`. Properties: `items`. Events: `openchange`, `openchangecomplete`, `payloadchange`, `action`, `dismissattempt`.
- `<ui-menu-sub>`: `open`, `default-open`, `pending-announcement: string = "Loading"`, `loop = true`, `delay: number = 100`. Events: `openchange`, `openchangecomplete`, `payloadchange`, `action`, `checkedchange`, `valuechange`, `dismissattempt`.
- `<ui-menu-trigger>`: `disabled`, `focusable-when-disabled`, `shortcut: string`. Properties: `payload`.
- `<ui-menu-context-trigger>`: `disabled`. Properties: `payload`.
- `<ui-menu-content>`: `side: "top" | "bottom" | "left" | "right" | "start" | "end" | "inline-start" | "inline-end" = "bottom"`, `align: "center" | "start" | "end" = "start"`, `side-offset: number = 4`, `align-offset: number`, `collision-padding: number = 8`, `arrow-padding: number = 6`, `container: string`, `anchor: string`, `final-focus: "none" | string | "trigger" = "trigger"`, `keep-mounted`.
- `<ui-menu-sub-content>`: `side: "top" | "bottom" | "left" | "right" | "start" | "end" | "inline-start" | "inline-end" = "bottom"`, `align: "center" | "start" | "end" = "start"`, `side-offset: number = 4`, `align-offset: number`, `collision-padding: number = 8`, `arrow-padding: number = 6`, `anchor: string`, `final-focus: "none" | string | "trigger" = "trigger"`, `keep-mounted`.
- `<ui-menu-sub-trigger>`: `disabled`, `focusable-when-disabled`, `shortcut: string`. Properties: `payload`.
- `<ui-menu-item>`: `value: string`, `label: string`, `disabled`, `destructive`, `shortcut: string`, `close-on-select = true`. Events: `select`.
- `<ui-menu-checkbox-item>`: `value: string`, `label: string`, `disabled`, `checked`, `default-checked`, `close-on-select`. Events: `checkedchange`.
- `<ui-menu-radio-group>`: `value: string`, `default-value: string`. Events: `valuechange`.
- `<ui-menu-radio-item>`: `value: string`, `label: string`, `disabled`, `close-on-select`.
- `<ui-menu-item-indicator>`: `keep-mounted`.
- `<ui-menu-item-icon>`: `mirror`.

### [Menubar](./components/menubar.md)

Move between an application’s menus with one tab stop.

```text
ui-menubar
├── ui-menu
│   ├── ui-menu-trigger
│   │   └── button
│   └── ui-menu-content
│       ├── ui-menu-item
│       └── ui-menu-item
└── ui-menu
    ├── ui-menu-trigger
    │   └── button
    └── ui-menu-content
        ├── ui-menu-item
        └── ui-menu-item
```

Each Menu joins its surrounding Menubar automatically. There are no separate menubar trigger or item components. Name the bar with `aria-label` when people need to distinguish it from another one.

- `<ui-menubar>`: `orientation: "horizontal" | "vertical" = "horizontal"`, `loop = true`, `disabled`, `modal: boolean | "pointer" = "pointer"`.

### [Meter](./components/meter.md)

Show a measurement within a known range, such as storage used or an account quota.

```text
ui-meter
├── ui-meter-label
├── ui-meter-value
└── ui-meter-track
    └── ui-meter-indicator
```

- `ui-meter` holds the value and range.
- `ui-meter-label` gives it a visible name. You can use `aria-label` on the root instead.
- `ui-meter-value` displays the formatted value.
- `ui-meter-track` gives the bar its size, and `ui-meter-indicator` fills it.

The value is already part of the root's accessible description. The visible value is hidden from screen readers to avoid reading it twice.

- `<ui-meter>`: `min: number = 0`, `max: number = 100`, `locale: string`, `value: number`. Properties: `format`, `getValueLabel`.

### [Navigation Menu](./components/navigation-menu.md)

Groups site links into panels that open from a row of triggers.

```text
ui-navigation-menu
├── ui-navigation-menu-list
│   ├── ui-navigation-menu-item
│   │   ├── ui-navigation-menu-trigger
│   │   │   └── button
│   │   └── ui-navigation-menu-content
│   │       └── ui-navigation-menu-link
│   │           └── a
│   └── ui-navigation-menu-item
│       ├── ui-navigation-menu-trigger
│       │   └── button
│       └── ui-navigation-menu-content
│           └── ui-navigation-menu-link
│               └── a
└── ui-navigation-menu-viewport
```

The trigger and the link wrap your own `<button>` and `<a>`, so they stay a real button and a real link. The list and its items take the `list` and `listitem` roles.

Give the navigation an `aria-label`. Each item holds a trigger and its panel, or a plain link. This follows the [disclosure navigation pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/): buttons show groups of ordinary links. Use a Menu for actions instead.

The viewport holds the open panel and follows its size and position. Size it with `--viewport-width` and `--viewport-height` and clip its overflow when you use one; [Contents in the Viewport](./components/navigation-menu.md#contents-in-the-viewport) explains the geometry. You can also [leave the viewport out](./components/navigation-menu.md#without-a-viewport) and position each panel separately.

- `<ui-navigation-menu>`: `container: string`, `value: string`, `default-value: string`, `delay: number = 50`, `close-delay: number = 50`, `open-on-hover = true`, `close-on-select = true`, `orientation: "horizontal" | "vertical" = "horizontal"`. Events: `valuechange`, `openchangecomplete`.
- `<ui-navigation-menu-item>`: `value: string`.
- `<ui-navigation-menu-trigger>`: `disabled`.
- `<ui-navigation-menu-content>`: `side: "top" | "bottom" | "left" | "right" | "start" | "end" | "inline-start" | "inline-end" = "bottom"`, `align: "center" | "start" | "end" = "start"`, `side-offset: number = 4`, `align-offset: number = 0`, `collision-padding: number = 8`, `arrow-padding: number = 6`, `anchor: string`, `keep-mounted`, `hidden-until-found`.
- `<ui-navigation-menu-link>`: `current`, `close-on-select`.
- `<ui-navigation-menu-link-icon>`: `mirror`.
- `<ui-navigation-menu-viewport>`: `side: "top" | "bottom" | "left" | "right" | "start" | "end" | "inline-start" | "inline-end" = "bottom"`, `align: "center" | "start" | "end" = "start"`, `side-offset: number = 4`, `align-offset: number = 0`, `collision-padding: number = 8`, `arrow-padding: number = 6`, `anchor: string`.
- `<ui-navigation-menu-indicator>`: `follow-hover`.

### [Number Input](./components/number-input.md)

Enter numbers, step through values, and format them for a locale.

```text
ui-number-input
├── ui-number-input-scrub-area
│   └── ui-number-input-scrub-area-cursor
└── ui-number-input-group
    ├── ui-number-input-decrement
    │   └── button
    ├── ui-number-input-control
    │   └── input
    └── ui-number-input-increment
        └── button
```

`ui-number-input` holds the numeric value. `ui-number-input-group` wraps the text input and the optional step buttons. `ui-number-input-control` wraps your own `<input>`, and `ui-number-input-decrement` and `ui-number-input-increment` wrap your own `<button>`s, which change the value and repeat while held. Put input styles and accessible names on those native elements. `ui-number-input-scrub-area` is optional and changes the value as you drag it.

Typing updates the value when the text is valid and within bounds. Enter or blur commits it: the text is parsed, clamped, snapped to the step, and formatted. An empty input has the value `null`.

- `<ui-number-input>`: `value: number`, `default-value: number`, `min: number`, `max: number`, `step: number = 1`, `large-step: number`, `small-step: number`, `locale: string`, `wheel`, `disabled`, `read-only`, `required`, `name: string`, `form: string`. Properties: `format`. Events: `valuechange`, `valuecommit`.
- `<ui-number-input-increment>`: `disabled`.
- `<ui-number-input-decrement>`: `disabled`.
- `<ui-number-input-scrub-area>`: `orientation: "horizontal" | "vertical" = "horizontal"`, `pixels-per-step: number = 2`.

### [OTP Input](./components/otp-input.md)

Enter a one-time code with support for pasting, autofill, and native form validation.

```text
ui-otp-input
└── ui-otp-input-group
    ├── ui-otp-input-slot
    └── ui-otp-input-slot
```

`ui-otp-input` creates the native input and holds the code. `ui-otp-input-group` lays out a run of slots. Each `ui-otp-input-slot` displays the character at its place among the input's slots, or at its zero-based `index` if you set one. Add `ui-otp-input-separator` between groups when the code is easier to read in sections, like the dash in the example above.

Groups and separators change the presentation of one value. They do not create additional fields or tab stops: the slots display the value of a single native input, which handles selection, paste, undo, form submission, and autofill. It uses `autocomplete="one-time-code"` so supported browsers and password managers can offer a saved or received code.

- `<ui-otp-input>`: `value: string`, `default-value: string = ""`, `max-length: number = 6`, `pattern: "digits" | "letters" | "alphanumeric" = "digits"`, `input-mode: "none" | "text" | "tel" | "numeric" | "decimal"`, `text-align: "center" | "start" | "end" = "start"`, `auto-complete: string = "one-time-code"`, `disabled`, `read-only`, `required`, `name: string`, `form: string`. Events: `valuechange`, `valuecommit`.
- `<ui-otp-input-slot>`: `index: number`.

### [Pagination](./components/pagination.md)

Navigate pages with buttons, links, or your router.

```text
ui-pagination
└── ui-pagination-list
    ├── ui-pagination-item
    │   └── ui-pagination-previous
    │       └── button
    ├── template
    │   └── ui-pagination-item
    │       └── ui-pagination-link
    │           └── button
    ├── template
    │   └── ui-pagination-item
    │       └── ui-pagination-ellipsis
    └── ui-pagination-item
        └── ui-pagination-next
            └── button
```

Name the navigation with `aria-label`, then put the page links and steps in a list.

A list with a `<template>` renders the range from it: one copy for each page, with the page number in an empty button, and the `<template data-ellipsis>` for each gap. Without the ellipsis template, gaps get a plain `<ui-pagination-ellipsis>`. Links and steps wrap your own `<button>`, or an `<a>` with [`getHref`](./components/pagination.md#links), so style those. Links you write yourself, like a server's, take a `page` attribute.

The template keeps page entries keyed as the range moves. The current page's wrapped button gets `aria-current="page"` and `data-current`; an ellipsis shows “…” and is hidden from screen readers.

Give each step text or an `aria-label` on its wrapped button. At an end, the button gets `aria-disabled="true"` and `data-disabled` and stops changing the page. As a button, it stays in the tab order. Add `disabled` to `<ui-pagination>` to do the same for every page and step, like while results load. A controller still changes the page.

- `<ui-pagination>`: `page: number`, `default-page: number = 1`, `page-count: number`, `total: number`, `page-size: number = 10`, `siblings: number = 1`, `boundaries: number = 1`, `disabled`. Properties: `getHref`. Events: `pagechange`.
- `<ui-pagination-link>`: `page: number`.

### [Password Input](./components/password-input.md)

Enter a password, show or hide it, and use it in a native form.

```text
ui-password-input
├── input
└── ui-password-input-toggle
    └── button
```

`ui-password-input` holds the value and visibility state. It connects to your native input and to the button inside `ui-password-input-toggle`. The toggle switches the input between `password` and `text`, and its button is a `type="button"`, so pressing Enter in the input still submits the form.

Put form options such as `name`, `form`, `required`, `disabled`, and `read-only` on `ui-password-input`. Put other native input attributes, such as `autocomplete`, `placeholder` or `id`, on the `<input>`.

- `<ui-password-input>`: `value: string`, `default-value: string`, `visible`, `default-visible`, `name: string`, `form: string`, `required`, `disabled`, `read-only`. Events: `valuechange`, `visiblechange`.

### [Popover](./components/popover.md)

Edit or explore something beside its trigger.

```text
ui-popover
├── ui-popover-trigger
│   └── button
└── ui-popover-content
    ├── ui-popover-arrow
    ├── ui-popover-title
    ├── ui-popover-description
    └── ui-popover-close
        └── button
```

The content has the dialog role. Its title names it and its description adds context. The arrow is optional, and a popover can have several Close parts. The trigger can live inside the popover or [connect from elsewhere](./components/popover.md#triggers-outside-the-popover).

- `<ui-popover>`: `container: string`, `open`, `default-open`, `modal: boolean | "trap-focus"`, `open-on-hover`, `delay: number = 300`, `close-delay: number = 0`, `presentation: "popover" | "sheet" | "auto" = "popover"`, `dismissible = true`. Events: `openchange`, `openchangecomplete`, `payloadchange`, `dismissattempt`.
- `<ui-popover-trigger>`: `disabled`, `focusable-when-disabled`, `shortcut: string`. Properties: `payload`.
- `<ui-popover-shortcut>`: `shortcut: string`.
- `<ui-popover-content>`: `side: "top" | "bottom" | "left" | "right" | "start" | "end" | "inline-start" | "inline-end" = "bottom"`, `align: "center" | "start" | "end" = "center"`, `side-offset: number = 4`, `align-offset: number = 0`, `collision-padding: number = 8`, `container: string`, `arrow-padding: number = 6`, `anchor: string`, `initial-focus: "none" | string | "auto" | "content" = "auto"`, `final-focus: "none" | string | "trigger" = "trigger"`, `keep-mounted`, `inline`.

### [Preferences](./components/preferences.md)

Apply user preferences to data attributes so your styles can follow them.

```html
<ui-preferences>
  <ul data-slot="files">
    <li>Q3 roadmap.pdf</li>
    <li>Launch checklist.md</li>
  </ul>
</ui-preferences>
```

- `<ui-preferences>`: Properties: `preferences`.

### [Progress](./components/progress.md)

Show a task’s progress, or an indeterminate state while its progress is unknown.

```text
ui-progress
├── ui-progress-label
├── ui-progress-value
└── ui-progress-track
    └── ui-progress-indicator
```

- `ui-progress` holds the value and range.
- `ui-progress-label` gives it a visible name. You can use `aria-label` on the root instead.
- `ui-progress-value` displays the formatted value.
- `ui-progress-track` gives the bar its size, and `ui-progress-indicator` fills it.

The value is already part of the root's accessible description. The visible value is hidden from screen readers to avoid reading it twice.

- `<ui-progress>`: `min: number = 0`, `max: number = 100`, `locale: string`, `value: number`. Properties: `format`, `getValueLabel`.

### [Radio](./components/radio.md)

Choose one option, move the selection with arrow keys, and submit it with a form.

```text
ui-radio-group
├── ui-radio
│   └── ui-radio-indicator
└── ui-radio
    └── ui-radio-indicator
```

Give each radio a `value` and wrap it with its text in a label. The group's value is the checked radio's value, and the indicator shows while its radio is checked.

- `<ui-radio-group>`: `value: string`, `default-value: string`, `disabled`, `read-only`, `required`, `name: string`, `form: string`, `loop = true`. Events: `valuechange`.
- `<ui-radio>`: `value: string`, `disabled`.
- `<ui-radio-indicator>`: `keep-mounted`.

### [Rating](./components/rating.md)

Pick a score from a row of stars, whole or half, with a preview as the pointer moves over them.

```text
ui-rating
└── template
    └── ui-rating-item
```

`ui-rating` renders a `ui-rating-item` per star, copied from the one in its `<template>`, and the radios inside each. Without a template, the items are empty.

- `<ui-rating>`: `value: number`, `default-value: number`, `max: number = 5`, `step: number = 1`, `deselectable`, `disabled`, `read-only`, `required`, `name: string`, `form: string`, `loop`. Properties: `getValueLabel`. Events: `valuechange`.
- `<ui-rating-item>`: `index: number`.
- `<ui-rating-radio>`: `value: string`, `disabled`.

### [Resizable](./components/resizable.md)

Resize, collapse, and save panel layouts with pointer and keyboard controls.

```text
ui-resizable
├── ui-resizable-panel
├── ui-resizable-handle
└── ui-resizable-panel
```

Put a handle between the panels you want to resize, and name it with `aria-label`, like "Resize files". The group lays its panels out in a row, so give it a size, and each panel's size is a percentage of the space the panels share. A group can sit inside a panel, like an editor above a terminal.

- `<ui-resizable>`: `layout: string`, `default-layout: string`, `orientation: "horizontal" | "vertical" = "horizontal"`, `disabled`, `step: number = 1`, `large-step: number = 10`, `auto-save-id: string`. Properties: `storage`. Events: `layoutchange`, `layoutcommit`.
- `<ui-resizable-panel>`: `id: string`, `` default-size: number | `${number}px` | `${number}rem` | `${number}%` ``, `` min-size: number | `${number}px` | `${number}rem` | `${number}%` = 0 ``, `` max-size: number | `${number}px` | `${number}rem` | `${number}%` = 100 ``, `collapsible`, `` collapsed-size: number | `${number}px` | `${number}rem` | `${number}%` = 0 ``.
- `<ui-resizable-handle>`: `disabled`.

### [Scroll Area](./components/scroll-area.md)

Add styled scrollbars, edge indicators, and follow-to-end behavior to native scrolling.

```text
ui-scroll-area
├── ui-scroll-area-viewport
│   └── ui-scroll-area-content
└── ui-scroll-area-scrollbar
    └── ui-scroll-area-thumb
```

Put the content inside a viewport, then add a scrollbar for each axis you want to style.

The viewport is the real scroller. Give the root a size, and the viewport the root's full width and height. Scrollbars sit over the viewport's edges. A thumb appears when its axis overflows; [`type`](./components/scroll-area.md#when-scrollbars-show) controls when the scrollbar is visible. Render only the scrollbars you want: with none, the browser's own scrollbars stay.

The scroll-to-end part wraps your own `<button>`, so it keeps everything a native button does. The other parts are the elements themselves, and display as blocks.

- `<ui-scroll-area>`: `type: "scroll" | "always" | "auto" | "hover" = "hover"`, `scroll-hide-delay: number = 600`, `stick-to-end`.
- `<ui-scroll-area-scrollbar>`: `orientation: "horizontal" | "vertical" = "vertical"`.

### [Segmented Control](./components/segmented-control.md)

Pick one of a few options from a row of buttons, with an indicator that slides to the choice.

```text
ui-segmented-control
├── ui-segmented-control-indicator
├── ui-segmented-control-item
└── ui-segmented-control-item
```

Give each item a `value`. The control's value is the checked item's value, and the indicator sits behind that item.

- `<ui-segmented-control>`: `value: string`, `default-value: string`, `disabled`, `read-only`, `required`, `name: string`, `form: string`, `loop = true`, `orientation: "horizontal" | "vertical" = "horizontal"`. Events: `valuechange`.
- `<ui-segmented-control-item>`: `value: string`, `disabled`.
- `<ui-segmented-control-indicator>`: `follow-hover`.

### [Select](./components/select.md)

Choose one value or several from a popup list.

```text
ui-select
├── ui-select-label
├── ui-select-trigger
│   └── button
│       └── ui-select-value
└── ui-select-content
    ├── ui-select-item
    └── ui-select-item
```

Start with a label, a trigger, and a list of items. `ui-select-value` shows the selected item's label inside the trigger. `ui-select-label` names the trigger; inside a Field, use its `ui-field-label` instead, as the examples do.

- `<ui-select>`: `container: string`, `value: string`, `default-value: string`, `open`, `default-open`, `multiple`, `query: string`, `default-query: string`, `filter: false | "startsWith" | "contains" = "contains"`, `status: "error" | "idle" | "loading" = "idle"`, `placeholder: string`, `loop = true`, `virtual-focus`, `modal: boolean | "pointer" = "pointer"`, `presentation: "popover" | "sheet" | "auto" = "popover"`, `disabled`, `read-only`, `required`, `name: string`, `form: string`, `auto-complete: string`, `dismissible = true`. Properties: `items`, `emptyItems`, `announcement`, `itemToValue`, `itemToLabel`, `isItemEqualToValue`. Events: `openchange`, `openchangecomplete`, `querychange`, `loadmore`, `highlight`, `dismissattempt`, `valuechange`.
- `<ui-select-trigger>`: `disabled`.
- `<ui-select-value>`: `placeholder: string`, `max-labels: number`. Properties: `getMoreLabel`.
- `<ui-select-clear>`: `keep-mounted`.
- `<ui-select-content>`: `side: "top" | "bottom" | "left" | "right" | "start" | "end" | "inline-start" | "inline-end" = "bottom"`, `align: "center" | "start" | "end" = "start"`, `side-offset: number = 4`, `align-offset: number = 0`, `collision-padding: number = 8`, `arrow-padding: number = 6`, `container: string`, `anchor: string`, `align-item-with-trigger`, `keep-mounted`.
- `<ui-select-item>`: `label: string`, `disabled`, `index: number`, `value: string`.
- `<ui-select-item-indicator>`: `keep-mounted`.
- `<ui-select-item-icon>`: `mirror`.

### [Separator](./components/separator.md)

Divide groups of content with a horizontal or vertical line.

```html
<section>
  <h2>Hollis Grant</h2>
  <ui-separator></ui-separator>
  <p>Designs the billing and onboarding flows.</p>
</section>
```

- `<ui-separator>`: `orientation: "horizontal" | "vertical" = "horizontal"`, `decorative`.

### [Slider](./components/slider.md)

Adjust a number or a range with draggable thumbs and keyboard controls.

```text
ui-slider
├── ui-slider-value
└── ui-slider-control
    └── ui-slider-track
        ├── ui-slider-indicator
        └── ui-slider-thumb
```

A control handles presses around the track. Put a thumb on that track for each value.

- **ui-slider** holds the value and is a group around the thumbs.
- **ui-slider-control** is where presses land. Pressing it moves the nearest thumb and starts a drag. Give it some height around a thin track.
- **ui-slider-track** is the rail the thumbs move along. Thumbs and the indicator are placed in percentages of it with inline styles, so give it a size. It's the positioned box.
- **ui-slider-indicator** fills the track up to a single thumb, or between the first and last thumb of a range.
- **ui-slider-thumb** is what you drag. Give each one a size.
- **ui-slider-value** shows the formatted value, and a range joined with an en dash. It's optional.

Each thumb renders a visually hidden `<input type="range">` inside itself. That input is what takes focus, so
screen readers on phones adjust it with their own gestures. Style focus on the thumb with `:has(:focus-visible)`.
`<ui-slider>` is form-associated, so it is what the form sees. An empty `<ui-slider-value>` shows the
formatted value.

A single thumb is named by a `ui-field-label` in a `ui-field`, or by `aria-label` on the thumb. In a range, give
each thumb its own `aria-label`, like "Minimum price", and name the group with a `ui-field-label` or
`aria-label` on the slider.

- `<ui-slider>`: `value: number`, `default-value: number`, `min: number = 0`, `max: number = 100`, `step: number = 1`, `large-step: number`, `min-steps-between-thumbs: number = 0`, `orientation: "horizontal" | "vertical" = "horizontal"`, `thumb-alignment: "center" | "edge" = "center"`, `disabled`, `read-only`, `required`, `name: string`, `form: string`, `locale: string`. Properties: `format`. Events: `valuechange`, `valuecommit`.
- `<ui-slider-thumb>`: `index: number = 0`.

### [Switch](./components/switch.md)

Turn a setting on or off.

```text
ui-switch
└── ui-switch-thumb
```

Wrap the switch and its text in a label. The thumb stays mounted and gets the switch's state, so CSS can slide it from one end to the other.

- `<ui-switch>`: `checked`, `default-checked`, `disabled`, `read-only`, `required`, `name: string`, `value: string = "on"`, `form: string`. Events: `checkedchange`.

### [Tabs](./components/tabs.md)

Switch between related panels with one tab selected at a time.

```text
ui-tabs
├── ui-tabs-list
│   ├── ui-tabs-tab
│   │   └── button
│   └── ui-tabs-tab
│       └── button
├── ui-tabs-panel
└── ui-tabs-panel
```

Give each tab and its panel the same unique `value`. Give the list an accessible name. Put a native button inside each `ui-tabs-tab`. Set `default-value` to choose the initial tab; otherwise, the first enabled tab is selected.

- `<ui-tabs>`: `value: string`, `default-value: string`, `orientation: "horizontal" | "vertical" = "horizontal"`, `activation: "automatic" | "manual" = "automatic"`, `loop = true`, `hidden-until-found`. Events: `valuechange`.
- `<ui-tabs-tab>`: `value: string`, `disabled`.
- `<ui-tabs-tab-icon>`: `mirror`.
- `<ui-tabs-indicator>`: `follow-hover`.
- `<ui-tabs-panel>`: `value: string`, `keep-mounted`, `hidden-until-found`.

### [Textarea](./components/textarea.md)

Enter multiple lines of text, grow the field as you type, and connect it to a form.

```html
<ui-textarea>
  <textarea
    aria-label="Message"
    placeholder="Type your message here…"
  ></textarea>
</ui-textarea>
```

- `<ui-textarea>`: `value: string`, `default-value: string`, `auto-resize`, `submit-shortcut: "enter" | "mod+enter"`. Events: `valuechange`.

### [Time Input](./components/time-input.md)

Type a time one part at a time, on the clock your user's language uses.

```text
ui-time-input
├── ui-time-input-segment
│   └── input
└── ui-time-input-segment
```

`<ui-time-input>` renders a group with one `<ui-time-input-segment>` for each part of the time, and the text between them.

- `<ui-time-input>`: `value: string`, `default-value: string`, `granularity: "day" | "hour" | "minute" | "second" = "day"`, `hour-cycle: number`, `min: string`, `max: string`, `locale: string`, `disabled`, `read-only`, `required`, `name: string`, `form: string`. Events: `valuechange`.
- `<ui-time-input-segment>`: Properties: `segment`.

### [Timeline](./components/timeline.md)

Show dated events in order, like an activity feed, a changelog or an order's progress, with arrow keys between them.

```text
ui-timeline
├── ui-timeline-item
│   ├── ui-timeline-marker
│   ├── ui-timeline-connector
│   ├── ui-timeline-title
│   ├── ui-timeline-time
│   │   └── time
│   └── ui-timeline-description
└── ui-timeline-item
```

Every part inside an item is optional. `ui-timeline-marker` is the dot or icon on the line, and `ui-timeline-connector` the line to the next event. Both are hidden from screen readers, so they're only for looks.

- `<ui-timeline>`: `orientation: "horizontal" | "vertical" = "vertical"`, `loop = true`, `feed`, `busy`.
- `<ui-timeline-item>`: `value: string`, `status: "complete" | "current" | "upcoming"`.

### [Toast](./components/toast.md)

Show notifications with actions, timed dismissal, and screen reader announcements.

```text
ui-toast-region
└── template
    └── ui-toast
        ├── ui-toast-title
        ├── ui-toast-description
        ├── ui-toast-action
        │   └── button
        └── ui-toast-close
            └── button
```

The region clones the `ui-toast` in its `template` for each toast in its queue, newest first. A toast is named by its title and described by its description. Empty title, description and action parts show the text from the toast's data, so a region's template is usually the same few parts. An empty `ui-toast-close` shows the toast's cancel and runs its `onCancel`, and hides when the toast has none. A close button named by `aria-label`, `aria-labelledby` or `title`, like an icon drawn in CSS, stays your own close.

- `<ui-toast-region>`: `side: "top" | "bottom" = "bottom"`, `align: "center" | "start" | "end" = "end"`, `max-visible: number = 3`, `expanded`, `shortcut: string = "F6"`, `pending-announcement: string = "Loading"`. Properties: `toaster`, `renderToast`.
- `<ui-toast-action>`: `dismiss`. Events: `action`.
- `<ui-toast-close>`: Events: `action`.

### [Toggle](./components/toggle.md)

Keep a button pressed, or group toggles with a shared value and arrow-key navigation.

```text
ui-toggle
└── button
    └── ui-toggle-icon
```

And a `ui-toggle-group`:

```text
ui-toggle-group
├── ui-toggle
│   └── button
│       └── ui-toggle-icon
└── ui-toggle
    └── button
        └── ui-toggle-icon
```

`ui-toggle` wraps a native button, which reports its state with `aria-pressed`. `ui-toggle-icon` is optional: it holds an icon and hides it from screen readers. In a group, give each toggle a `value`; the group's value lists the pressed ones.

- `<ui-toggle>`: `pressed`, `default-pressed`, `value: string`, `disabled`, `focusable-when-disabled`. Events: `pressedchange`.
- `<ui-toggle-icon>`: `mirror`.
- `<ui-toggle-group>`: `value: string`, `default-value: string`, `multiple`, `deselectable = true`, `disabled`, `orientation: "horizontal" | "vertical" = "horizontal"`, `loop = true`. Events: `valuechange`.

### [Token Input](./components/token-input.md)

Mix editable text with tokens for files, people, tags, and other references.

```text
ui-token-input
├── ui-token-input-editor
└── ui-trigger-menu
```

And for each token, inside a `<template>`:

```text
ui-token-input-token
└── ui-token-input-token-remove
```

`ui-token-input` holds the value, and `ui-token-input-editor` is the text people edit. A Trigger Menu inside it suggests tokens when someone types `@`, `/`, or another trigger. Put a `<template>` inside it, or set its `renderToken` property, to give each token your own markup.

- `<ui-token-input>`: `value: string`, `submit-shortcut: "enter" | "mod+enter" = "enter"`, `token-deletion: "select" | "whole" | "revert" = "whole"`, `copy: "label" | "codec" = "codec"`, `disabled`, `read-only`, `required`, `name: string`, `form: string`. Properties: `defaultValue`, `codec`, `getTokenDescription`, `history`, `renderToken`. Events: `valuechange`.
- `<ui-token-input-editor>`: `placeholder: string`.
- `<ui-token-input-token>`: `token: string`.
- `<ui-token-input-token-remove>`: `token: string`.

### [Toolbar](./components/toolbar.md)

Give buttons, toggles, menus and fields one tab stop with arrow-key navigation.

```text
ui-toolbar
├── ui-toolbar-button
│   └── button
├── ui-toolbar-separator
├── ui-toolbar-group
│   ├── ui-toolbar-button
│   │   └── button
│   └── ui-toolbar-button
│       └── button
├── ui-toolbar-link
│   └── a
└── ui-toolbar-input
    └── input
```

Put buttons, links and fields straight inside the toolbar, each in its part: a native `button` in `ui-toolbar-button`, a link in `ui-toolbar-link` and an `input` in `ui-toolbar-input`. `ui-toolbar-group` names a set of related items, and `ui-toolbar-separator` draws a line between sets. Toggles and toggle groups join the toolbar on their own, and menu and select triggers join through `ui-toolbar-button`.

- `<ui-toolbar>`: `orientation: "horizontal" | "vertical" = "horizontal"`, `loop = true`, `disabled`.
- `<ui-toolbar-button>`: `disabled`, `focusable-when-disabled = true`.
- `<ui-toolbar-input>`: `disabled`, `focusable-when-disabled = true`.
- `<ui-toolbar-group>`: `disabled`.

### [Tooltip](./components/tooltip.md)

Name a control or add a short hint on hover and keyboard focus.

```text
ui-tooltip
├── ui-tooltip-trigger
│   └── button
└── ui-tooltip-content
    ├── ui-tooltip-arrow
    └── ui-tooltip-shortcut
```

Wrap the trigger and its hint in a tooltip. The trigger wraps your own `<button>` or link, so it keeps everything a native button does. The arrow and the shortcut are optional.

The content has the `tooltip` role, and it's in the page from the start, hidden, so it names or describes its trigger before focus reaches it. It names a trigger without a name of its own, like a button with only an icon, and describes any other: one with text, an `aria-label` or a `title`. `type="label"` or `type="description"` overrides the guess. Keep it to plain text: a tooltip can't be focused, so links or buttons inside it can't be reached. For anything interactive, use a Popover or a Hover Card.

- `<ui-tooltip>`: `container: string`, `open`, `default-open`, `delay: number = 600`, `close-delay: number = 0`, `disabled`, `toggleable`, `close-on-press = true`, `type: "label" | "description"`, `shortcut: string`. Events: `openchange`, `openchangecomplete`, `payloadchange`.
- `<ui-tooltip-trigger>`: Properties: `payload`.
- `<ui-tooltip-content>`: `side: "top" | "bottom" | "left" | "right" | "start" | "end" | "inline-start" | "inline-end" = "top"`, `align: "center" | "start" | "end" = "center"`, `side-offset: number = 4`, `align-offset: number = 0`, `collision-padding: number = 8`, `container: string`, `arrow-padding: number = 6`, `anchor: string`.
- `<ui-tooltip-shortcut>`: `shortcut: string`.

### [Tree](./components/tree.md)

Browse a hierarchy of files, pages, or choices with expandable branches.

```text
ui-tree
├── ui-tree-item
│   ├── ui-tree-item-label
│   │   └── ui-tree-item-indicator
│   └── ui-tree-group
│       └── ui-tree-item
│           └── ui-tree-item-label
└── ui-tree-item
    └── ui-tree-item-label
```

Give the tree an accessible name and every item a unique `value`. An item with a `ui-tree-group` inside it is a branch. The group holds its children; the label names the item. The indicator and checkbox are optional, and they belong to the item around them, so put them inside its label to make them part of the row.

- `<ui-tree>`: `mode: "multiple" | "none" | "single" = "single"`, `value: string`, `default-value: string`, `activation: "automatic" | "manual" = "manual"`, `expanded: string`, `default-expanded: string`, `expand-on-press = true`, `checkable`, `checked: string`, `default-checked: string`, `check-strategy: "branch" | "leaf" | "trunk" | "independent" = "leaf"`, `pending-announcement: string = "Loading"`, `current: string`, `disabled`, `focusable-when-disabled = true`, `keep-mounted`, `hidden-until-found`. Properties: `items`, `paths`, `loadChildren`, `announcement`. Events: `valuechange`, `expandedchange`, `checkedchange`, `action`, `highlight`.
- `<ui-tree-item>`: `value: string`, `branch`, `disabled`, `label: string`.
- `<ui-tree-group>`: `keep-mounted`, `hidden-until-found`.

### [Trigger Menu](./components/trigger-menu.md)

"Opens suggestions at the caret when you type a trigger such as @, /, or #."

```text
ui-trigger-menu
├── ui-trigger-menu-input
│   └── textarea
├── ui-trigger-menu-status
└── ui-trigger-menu-content
    ├── ui-trigger-menu-empty
    └── ui-trigger-menu-list
        ├── ui-trigger-menu-item
        └── ui-trigger-menu-item
```

`ui-trigger-menu` holds the triggers and what each one lists, set as its `triggers` property. `ui-trigger-menu-input` wraps the `<textarea>` or `<input>` people type in, and `ui-trigger-menu-content` is the popup with the suggestions. Without a `ui-trigger-menu-content` among its direct children, the menu renders the current trigger's items for you, and so does a list without items of its own. Inside a Token Input, leave out `ui-trigger-menu-input`: the menu suggests into the token input.

- `<ui-trigger-menu>`: `container: string`, `open`, `pending-announcement: string = "Loading"`, `status: "error" | "idle" | "loading" = "idle"`, `auto-highlight = true`, `loop = true`, `shortcut: string = "ctrl+space"`, `dismissible = true`. Properties: `triggers`, `editor`. Events: `openchange`, `openchangecomplete`, `querychange`, `itemselect`, `dismissattempt`.
- `<ui-trigger-menu-content>`: `side: "top" | "bottom" | "left" | "right" | "start" | "end" | "inline-start" | "inline-end" = "bottom"`, `align: "center" | "start" | "end" = "start"`, `side-offset: number = 4`, `align-offset: number = 0`, `collision-padding: number = 8`, `arrow-padding: number = 6`, `container: string`, `anchor: string`, `keep-mounted`.
- `<ui-trigger-menu-item>`: `value: string`, `label: string`, `keywords: string`, `disabled`.
- `<ui-trigger-menu-item-icon>`: `mirror`.

### [Waterfall](./components/waterfall.md)

Show a trace or a page's requests as bars on a shared time axis, with spans that expand to show what they started.

```text
ui-waterfall
├── ui-waterfall-header-row
│   ├── ui-waterfall-column-header
│   └── ui-waterfall-column-header
│       ├── ui-waterfall-axis
│       │   └── ui-waterfall-tick
│       └── ui-waterfall-mark
├── ui-waterfall-row
│   ├── ui-waterfall-row-header
│   │   └── ui-waterfall-indicator
│   ├── ui-waterfall-cell
│   └── ui-waterfall-bar
└── ui-waterfall-row
    ├── ui-waterfall-row-header
    └── ui-waterfall-bar
```

Pass every span as `items` and write a `ui-waterfall-row` for each with the span's `value`. The rows are flat siblings: the waterfall reads each one's level, place among its siblings and children from `items`. Give the waterfall an accessible name.

`ui-waterfall-row-header` names the span, and holds the `ui-waterfall-indicator` of a span with children. `ui-waterfall-bar` is the cell on the time axis. `ui-waterfall-cell` is any other column, like a status or a size. The header row, the axis and marks are optional.

- `<ui-waterfall>`: `value: string`, `default-value: string`, `expanded: string`, `default-expanded: string`, `locale: string`. Properties: `items`, `range`, `format`, `getBarLabel`. Events: `valuechange`, `expandedchange`, `highlight`.
- `<ui-waterfall-axis>`: `max-ticks: number = 6`.
- `<ui-waterfall-tick>`: `time: number`.
- `<ui-waterfall-mark>`: `time: number`.
- `<ui-waterfall-row>`: `value: string`.
