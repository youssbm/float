<div align="center">

<img src="src/icons/icon128.png" alt="" width="84">

# Float

**A fast, minimal command palette for Chromium browsers. Jump to any tab, bookmark or page, search the web, and run `!bangs` without ever reaching for the mouse.**

[![CI](https://github.com/youssbm/float/actions/workflows/ci.yml/badge.svg)](https://github.com/youssbm/float/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-green)
![Manifest V3](https://img.shields.io/badge/Chrome%20extension-Manifest%20V3-4285F4)
![Chromium 121+](https://img.shields.io/badge/Chromium-121%2B-555)
![Runtime dependencies: 0](https://img.shields.io/badge/runtime%20dependencies-0-brightgreen)

<img src="docs/hero.webp" alt="Float's palette floating over a web page, listing open tabs" width="860">

</div>

Arc and Zen got one thing very right: you hit a key, a small box floats over the page, and you are wherever you want to be.
Float brings that to any Chromium browser, as an extension with no dependencies that is **already open before you finish pressing the key**.

- ⚡ **Instant.** The palette is built while the page is idle and is complete in its first frame. Nothing loads, nothing flickers.
- 🔎 **One box for everything.** Open tabs, bookmarks, history, browser pages like `flags`, URLs and web searches.
- 🧠 **Fuzzy, forgiving search.** Words match in any order, in the title or the URL. Type `gthb` and find github.com.
- 💡 **Google suggestions,** added below your own results as you type, so what you already have always comes first. *(Optional)*
- ❗ **`!bangs`** like `!yt lofi beats` or `rust !gh`, from Helium's list of over 10,000 sites, stored locally.
- ✏️ **Edit the current URL** in place with a second shortcut, instead of opening another tab.
- 🎯 **Search just one source:** tabs, bookmarks or history, each bindable to its own key.
- 🎨 **Follows light and dark mode,** and every color is yours to change. Settings live inside the palette itself.
- 🪶 **Light on the browser.** A 17 KB script per tab, no work until the page is idle, bounded memory, and a service worker that stays asleep during normal browsing.

<div align="center">

<img src="docs/search.webp" alt="Typing 'design' lists a matching tab, a bookmark and a history page, then three Google suggestions" width="860">

</div>

## Install (about 2 minutes)

Float is not in the Chrome Web Store yet, so you load it as an unpacked extension. You need a Chromium-based browser
(Chrome, Edge, Brave, Vivaldi, [Helium](https://github.com/imputnet/helium)…, version 121 or newer) and [Node.js](https://nodejs.org/).

```sh
git clone https://github.com/youssbm/float.git
cd float
npm ci
npm run build
```

Then, in your browser:

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and select the `dist` folder inside `float`.
3. Press **Alt+T** on any web page. That's it. A welcome page also opens the first time to get you started.

> **Keep the folder.** The browser loads the extension from `dist`, so don't delete it.
> **To update:** `git pull`, `npm ci`, `npm run build`, then click the reload icon on Float's card in `chrome://extensions`.
> Float's extension ID is fixed, so your settings survive reinstalls and updates.

### Make it your new-tab shortcut

The default shortcuts are **Alt+T** (open the palette) and **Alt+L** (edit the current page's URL). Change them at
`chrome://extensions/shortcuts`. Float also replaces the new tab page, so a new tab is a palette too.

Browsers that let extensions take over **Ctrl+T**, such as [Helium](https://github.com/imputnet/helium), can bind it there:
Ctrl+T then opens Float instead of a blank tab. In others, Ctrl+T is reserved by the browser.

| Browser | Status |
|---|---|
| Helium on Windows | ✅ Where Float is developed and where its automated tests run. Ctrl+T can be bound. |
| Chrome, Edge, Brave, Vivaldi | 🧪 Should work (Chromium 121+), but are not tested by the author. [Reports welcome.](https://github.com/youssbm/float/issues) |

## Using it

| You want to… | Do this |
|---|---|
| Open the palette | **Alt+T** (or Ctrl+T where the browser allows it). Press it again to close |
| Switch to a tab | Type a few letters, then **Enter**. The list starts with your most recent tabs |
| Open a page or search | **Enter** opens it in a **new tab**. **Shift+Enter** opens it in the **current tab** |
| Open a word as a `.com` | Type a single word like `github`, then **Ctrl+Enter** opens `www.github.com`, as in the address bar (**Ctrl+Shift+Enter** in the current tab) |
| Move the selection | **↑ ↓**, **Tab / Shift+Tab**, or **Ctrl+N / Ctrl+P** (**Ctrl+J / Ctrl+K**) |
| Edit the current page's URL | **Alt+L**. The URL is selected; **Enter** changes this page instead of opening a tab |
| Search with a bang | `!yt lofi beats` (a chip appears), or end with one: `rust !gh` |
| Search only tabs, bookmarks or history | Type `search tabs` and press Enter, or bind a key to it |
| Open a browser page | Type its name, like `flags` or `extensions`. `helium://flags` and `brave://flags` work too |
| Go up one level | **Esc**, or **Backspace** at the start of the box to remove a chip |
| Change a setting | Type `Float options` and press Enter |

On browser pages Float can't draw over (`chrome://` pages, the Web Store), the same shortcut opens Float's own palette
page in a new tab instead, so it works everywhere.

<div align="center">

<img src="docs/bangs.webp" alt="A leading bang becomes a YouTube chip; a trailing bang searches GitHub" width="860">

</div>

## Make it yours

Everything is configurable from inside the palette. Type **Float options** and press Enter. No separate settings page, no restart.

<div align="center">

<img src="docs/modes.webp" alt="The tabs scope with a chip, next to Float's options listed in the palette" width="860">

</div>

| Setting | What it does |
|---|---|
| **Shortcut / Edit URL shortcut** | Shows the bound keys; Enter opens the browser's shortcut page |
| **Theme** and **Edit colors** | Follow the browser, force light or dark, and override any of the six colors with any CSS color |
| **New tab page** | Float, the browser's own page, or any URL you choose |
| **Focus palette on new tabs** | Make the palette (not the address bar) take the keyboard on a new tab |
| **Search URL** | Where web searches go, e.g. `https://kagi.com/search?q=%s`. Empty uses the browser's default engine |
| **Search suggestions** | Google's suggestions below your results. On by default; turn it off for zero network use |
| **Search sources** | Turn tabs, pinned tabs, bookmarks, history and browser pages on, off, or *when typed* |
| **Bangs** | Turn `!bangs` on or off |
| **Fallback URL** | What opens on pages Float can't appear on. Empty uses Float's own palette page |
| **Startup page** | Copies Float's address and opens the browser's startup settings, to open Float when the browser launches |

<div align="center">

<img src="docs/themes.webp" alt="The palette in dark mode and in light mode with a different background" width="860">

</div>

## Privacy and permissions

Float has no account, no telemetry and no server of its own. The one thing that leaves your machine is **search suggestions**:

- While you type text that isn't a URL, a bang or a scope search, Float asks **Google** for suggestions, after a short typing pause.
- The request carries **no cookies**, is **never sent from incognito windows**, and is never sent for URLs or bangs.
- **Turn it off** in Float options (*Search suggestions*) and Float makes **no network requests at all**.

Everything else, your tabs, bookmarks, history and the bang list, stays in your browser. Web searches use your browser's search
engine, or the Search URL you set.

| Permission | Why |
|---|---|
| Read and change all your data on all websites | Shows the palette on top of the current page. Float's script is loaded in every page ahead of time so the palette opens instantly; it only adds the palette's own element and doesn't read or change anything else on the page. |
| `tabs` | Searches open tabs by title and URL, including browser pages like `chrome://settings`. |
| `bookmarks`, `history` | Searches your bookmarks and history. |
| `favicon` | Shows site icons from the browser's local icon cache. |
| `search` | Runs web searches with your default search engine. |
| `scripting` | Adds the palette to tabs where it isn't running yet: pages still loading, and tabs open since before Float was installed or updated. |
| `storage` | Saves your settings, and a local copy of the bang list (sourced from Helium). |

## Troubleshooting

<details><summary><b>Alt+T does nothing</b></summary>

Another extension or the browser may own that key. Pick a different one at `chrome://extensions/shortcuts`. Also check that
Float is enabled and, after an update, that you clicked its reload icon. Tabs open since before Float was installed get the palette
the first time you press the key.
</details>

<details><summary><b>The palette opens in a new tab instead of over the page</b></summary>

That is the fallback. Browsers don't let extensions draw on `chrome://` pages, the Web Store, and a few other sites, so
Float opens its own palette page there. You can choose a different page in *Fallback URL*.
</details>

<details><summary><b>Ctrl+T still opens a blank tab</b></summary>

Most browsers reserve Ctrl+T. In one that lets extensions use it (like Helium) bind it at `chrome://extensions/shortcuts`.
Otherwise use Alt+T, and set *New tab page* to Float so a new tab is a palette too.
</details>

<details><summary><b>The new tab focuses the address bar, not the palette</b></summary>

Browsers force the address bar on new tab pages. With *Focus palette on new tabs* on (the default), Float swaps the new tab
for an identical one that takes the keyboard. It needs *New tab page* set to Float.
</details>

<details><summary><b>I don't want suggestions sent to Google</b></summary>

Type `Float options`, open **Search suggestions** and press Enter to turn it off. With it off, Float makes no network requests.
</details>

## How it works

Float is plain TypeScript bundled with esbuild, with **no runtime dependencies**. The palette lives in a closed shadow root in the browser's top layer,
so no page can restyle it or sit above it, and it is built and laid out while the page is idle so opening it is only a visibility toggle.
The service worker does the searching and ranking, keeps a bounded in-memory index of your recent history (5,000 entries) and
catches up lazily when the palette opens, instead of listening to every navigation. Site icons are decoded in the worker and drawn
as pixels, so they show up even on sites that block extension URLs.
[CLAUDE.md](CLAUDE.md) has the full architecture and the rules that keep it fast.

## Contributing and development

Issues and pull requests are welcome, especially **reports from browsers other than Helium**.

```sh
npm run watch        # rebuild on every change; reload the extension in the browser
npm run typecheck    # TypeScript
npm test             # the requirement tests, run in a real headless browser
npm run screenshots  # re-renders the images in docs/ from the real extension
```

Behavior is specified in [tests/requirements.md](tests/requirements.md): one row per behavior, and every automated row has a test that
fails if the row and the code disagree. `npm test` needs a Chromium that can load unpacked extensions (Helium on Windows by default;
set `FLOAT_TEST_BROWSER` to use another).

## Credits and license

Float was created by [Ethan Burke](https://github.com/ethantheb), whose [original project](https://github.com/ethantheb/float) this repository is a fork of.
This fork adds matching of words across a page's title and URL, Google search suggestions, a fix for the palette's size when
the window moves between displays with different scaling, CI, tests for each, and this README.

Visually it follows the palettes of [Zen](https://zen-browser.app/) and [Arc](https://arc.net/). The bang list comes from
[Helium](https://github.com/imputnet/helium). Float is developed with substantial help from AI models (Claude), with the direction and the testing by people.
Not affiliated with any browser vendor.

[MIT licensed](LICENSE).
