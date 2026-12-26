# Pixel UI

A clean, functional UI system for internal tools and one-off apps. Built on [Fylgja CSS](https://fylgja.dev).

Paper white, ink, warm greys and one navy accent. Red is only for problems. Light and dark. One CSS file, one small optional script, no framework.

See every part with its HTML: run `npm start` and open http://localhost:4400, or open `index.html` directly.

## Use it in a project

The repo is [pixlbs/pixel-ui](https://github.com/pixlbs/pixel-ui). Installing by version needs a release tag, see [Update once](#update-once).

### With npm (Astro, Vite, Laravel)

```sh
npm install "git+ssh://git@github.com/pixlbs/pixel-ui.git#semver:^1.0.0"
```

```js
import '@pixel-labs/ui/ui.css';
import { toast, timer } from '@pixel-labs/ui'; // only if you need it
```

### Without a build step (Python, plain HTML, a small Node server)

```sh
git submodule add git@github.com:pixlbs/pixel-ui.git ui
```

```html
<link rel="stylesheet" href="/ui/dist/ui.css">
<script src="/ui/dist/ui.global.js"></script> <!-- optional, gives you window.ui -->
```

Serve the whole `dist` folder: the CSS loads its fonts from `dist/fonts`.

### Start a new app

Open `index.html`, pick a layout under Layouts and copy its HTML.

## Update once

1. Change something here, usually in `src/`. Colours, radius and type are all in `src/tokens.css`.
2. Release it:

   ```sh
   git commit -am "Describe the change"
   npm version patch        # builds, checks, commits and tags
   git push --follow-tags
   ```

3. Pull it into a project:

   ```sh
   npm update @pixel-labs/ui            # npm
   git submodule update --remote ui     # submodule
   ```

Projects never change by themselves: each one stays on its version until you update it.

| Release | When | Reaches projects with `npm update` |
|---|---|---|
| `patch` | Fixes and small visual changes | yes |
| `minor` | New parts | yes |
| `major` | Renamed or removed classes or variables | no, change the range to `^2.0.0` |

## Rules

- **Layout:** Tiles (`ui-app` + `ui-tiles`) is the standard. Switch to `ui-focus` while someone is doing one thing. Use tables when there is more to compare than to press.
- **State:** always `data-state="todo | now | done | problem"`, always with a word next to it.
- **Buttons:** one `ui-primary` per view. Say what it does: "Log 5 entries", not "OK".
- **Access (WCAG 2.2 AA):** give every field a label. Anything you can drag also needs a button or field that does the same. If you redraw a part of the page, put the focus back. Give a `ui-scroll` without controls in it `tabindex="0"`, `role="region"` and an `aria-label`.
- **App name:** the `h1` in `ui-topbar` or the `strong` in `ui-side` gets its own font and loose pixels. Just write the name.
- **Colour:** use the variables. No new colours in a project.

## Light and dark

Light is off-white paper with navy. Dark is [Gruvbox Dark](https://github.com/morhetz/gruvbox) with a soft blue as the accent. Follows the system setting. To force one, set it on the page: `<html data-theme="light">`, or `dark`. Printing is always light.

To let people choose, put radios with the values `light` and `dark` in an element with `data-theme-switch`. The choice is kept in the browser. Load `ui.global.js` in the `<head>`, so the page does not flash.

A project that changes a colour sets both: `--ui-accent: light-dark(#14532d, #86efac);`

## Override something in one project

All of this lives in cascade layers, so any normal CSS in your project wins:

```css
:root { --ui-accent: light-dark(#14532d, #86efac); }
.ui-tile { min-block-size: 8rem; }
```

With Tailwind 4, set the layer order before any import, so its reset does not undo the buttons and its utilities still win:

```css
@layer theme, base, fylgja, ui, components, utilities;
@import "tailwindcss";
@import "@pixel-labs/ui/ui.css";
```

Tailwind 3 does not use layers. Turn off its reset there with `corePlugins: { preflight: false }`.

## Script

| | |
|---|---|
| `data-open="id"`, `data-close` | Opens and closes a `<dialog>` |
| `ui-stepper` with `data-step` | Minus and plus for a number input |
| `toast(text, { action, onAction })` | Short message. With an action it stays until someone uses or closes it |
| `timer({ onTick, onEnd, key })` | Countdown that stays right when the phone locks. `key` keeps it across reloads |
| `chart(node, { label, points, unit, limit })` | One line over time in a `ui-chart`, with hover, arrow keys and a table. Returns `update()` |
| `data-theme-switch`, `theme('dark')` | Light and dark switch that remembers the choice |
| `clock(75)`, `duration(75)` | `1:15`, `1h15m` |

## Work on it

`npm run build` writes `dist/`, which is committed so projects can install without building.
`npm test` checks that every class is documented and `dist/` is current.
