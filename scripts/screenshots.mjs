// Renders the README images in docs/ from the REAL extension: it loads dist/ in a browser with a
// throwaway profile, fills it with made-up tabs, bookmarks and history, opens the palette in each
// state and captures the panel itself. Only the wallpaper and window mock-ups behind it are drawn.
//
//   npm run build && node scripts/screenshots.mjs
//
// Needs a Chromium that loads unpacked extensions (FLOAT_TEST_BROWSER, default Helium on Windows).
// Suggestions are canned (served locally, see SUGGESTIONS), so the images are repeatable and offline.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const DIST = resolve('dist');
const OUT = resolve('docs');
const EXT = 'chrome-extension://ielgjbnkjikemadobenfanpmchjjokff';
const browserPath = process.env.FLOAT_TEST_BROWSER || join(process.env.LOCALAPPDATA || '', 'imput/Helium/Application/chrome.exe');
if (!existsSync(browserPath)) throw new Error(`Browser not found at ${browserPath}. Set FLOAT_TEST_BROWSER.`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// --- Made-up apps: a title, a host, and a colored icon each, so nothing imitates a real site. ---
const APPS = {
  mail: { title: 'Inbox (4) · Mailroom', host: 'mail.example.test', path: '/inbox', color: '#ef4444', glyph: 'M' },
  planner: { title: 'Q4 roadmap — Planner', host: 'planner.example.test', path: '/roadmap', color: '#8b5cf6', glyph: 'P' },
  sketch: { title: 'Design system · Sketchpad', host: 'sketchpad.example.test', path: '/files/design-system', color: '#f59e0b', glyph: 'S' },
  git: { title: 'Pull requests · float', host: 'git.example.test', path: '/youssbm/float/pulls', color: '#22c55e', glyph: 'G' },
  pulse: { title: 'Weekly metrics — Pulse', host: 'pulse.example.test', path: '/dashboards/weekly', color: '#06b6d4', glyph: 'P' },
  video: { title: 'Lo-fi beats to focus', host: 'video.example.test', path: '/watch', color: '#f43f5e', glyph: '▶' },
  docs: { title: 'Release notes — Docsy', host: 'docs.example.test', path: '/releases', color: '#3b82f6', glyph: 'D' },
  cal: { title: 'Calendar · Week 48', host: 'calendar.example.test', path: '/week', color: '#ec4899', glyph: 'C' },
  // History only:
  tokens: { title: 'Design tokens, explained — Docsy', host: 'docs.example.test', path: '/design-tokens', color: '#3b82f6', glyph: 'D' },
  a11y: { title: 'Accessibility checklist — Docsy', host: 'docs.example.test', path: '/accessibility', color: '#3b82f6', glyph: 'D' },
  // Bookmarks only:
  inspo: { title: 'Design inspiration board', host: 'inspo.example.test', path: '/design', color: '#a855f7', glyph: 'I' },
  roadmap: { title: 'Roadmap template — Planner', host: 'planner.example.test', path: '/templates/roadmap', color: '#8b5cf6', glyph: 'P' },
};

const icon = ({ color, glyph }) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${color}"/><text x="16" y="22.5" font-family="Segoe UI,Arial,sans-serif" font-size="18" font-weight="700" text-anchor="middle" fill="#fff">${glyph}</text></svg>`,
  );

const server = createServer();
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const PORT = server.address().port;
const urlOf = (slug) => `http://${APPS[slug].host}${APPS[slug].path}`;

const dir = mkdtempSync(join(tmpdir(), 'float-shots-'));
const browser = await puppeteer.launch({
  executablePath: browserPath,
  headless: true,
  userDataDir: dir,
  defaultViewport: { width: 1000, height: 700, deviceScaleFactor: 3 },
  args: [`--load-extension=${DIST}`, `--disable-extensions-except=${DIST}`, `--host-resolver-rules=MAP *.test 127.0.0.1:${PORT}`, '--no-first-run', '--no-default-browser-check'],
});

// Every app is served by its host and path (all `*.test` hosts resolve to this server).
const SUGGESTIONS = {
  design: ['design systems', 'design patterns', 'design thinking'],
  roadmap: ['roadmap examples', 'roadmap vs timeline', 'roadmap.sh'],
};
server.on('request', (req, res) => {
  if (req.url.startsWith('/__suggest')) {
    const q = new URL(req.url, 'http://x').searchParams.get('q') ?? '';
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify([q, SUGGESTIONS[q] ?? []]));
  }
  const host = (req.headers.host || '').split(':')[0];
  const path = new URL(req.url, 'http://x').pathname;
  const app = Object.values(APPS).find((a) => a.host === host && a.path === path);
  res.writeHead(app ? 200 : 404, { 'content-type': 'text/html; charset=utf-8' });
  res.end(app ? `<!doctype html><title>${app.title}</title><link rel="icon" href="${icon(app)}"><body style="background:#111"></body>` : 'not found');
});

async function worker() {
  for (let i = 0; i < 100; i++) {
    const t = browser.targets().find((x) => x.type() === 'service_worker' && x.url().startsWith(EXT));
    if (t) return t.worker();
    const p = await browser.newPage();
    await p.goto(`${EXT}/palette.html?fallback`).catch(() => {});
    await sleep(300);
    await p.close();
  }
  throw new Error('no service worker');
}
const sw = await worker();
const ev = (fn, ...a) => sw.evaluate(fn, ...a);
// Point the palette's suggestions at the canned list (the same seam the tests use).
await ev((u) => chrome.storage.local.set({ 'float:suggestUrl': u }), `http://127.0.0.1:${PORT}/__suggest?q=`);
// The bang list is written right after install.
for (let i = 0; i < 200 && !(await ev(async () => (await chrome.storage.local.get('bangs:version'))['bangs:version'])); i++) await sleep(100);

/** Opens a made-up app in a tab and waits until it (and its icon) is loaded. */
async function openApp(slug, { pinned = false, keep = true } = {}) {
  const tab = await ev((u) => chrome.tabs.create({ url: u, active: true }), urlOf(slug));
  for (let i = 0; i < 100 && (await ev(async (id) => (await chrome.tabs.get(id)).status, tab.id)) !== 'complete'; i++) await sleep(100);
  await sleep(700); // the icon
  if (pinned) await ev((id) => chrome.tabs.update(id, { pinned: true }), tab.id);
  if (!keep) await ev((id) => chrome.tabs.remove(id), tab.id);
  return tab;
}

// History first (tabs visited then closed), then bookmarks, then the open tabs.
for (const slug of ['tokens', 'a11y']) await openApp(slug, { keep: false });
for (const [slug] of [['inspo'], ['roadmap']]) {
  await ev((t, u) => chrome.bookmarks.create({ title: t, url: u }), APPS[slug].title, urlOf(slug));
  await openApp(slug, { keep: false }); // so its icon is known
}
for (const slug of ['cal', 'docs', 'video', 'pulse', 'git', 'sketch', 'planner']) await openApp(slug);
await openApp('mail', { pinned: true });

const settings = (o) => ev((o) => chrome.storage.sync.set(o), o);

/** Opens a palette page, runs `act(page)`, and returns the panel as a transparent PNG (+ its CSS size). */
async function capture(query, act, { page: pageName = 'palette.html' } = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1000, height: 760, deviceScaleFactor: 3 });
  await page.goto(`${EXT}/${pageName}${query ? '?' + query : ''}`);
  await page.waitForFunction(() => !!document.querySelector('float-root')?.shadowRoot?.querySelector('.row:not([hidden])'), { timeout: 15000 });
  await page.evaluate(() => {
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
  });
  if (act) await act(page);
  await sleep(500);
  const rect = await page.evaluate(() => {
    const r = document.querySelector('float-root').shadowRoot.querySelector('.panel').getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
  const png = await page.screenshot({ clip: rect, omitBackground: true });
  await page.close();
  return { src: 'data:image/png;base64,' + Buffer.from(png).toString('base64'), w: rect.width, h: rect.height };
}
const rowTitles = (page) => page.evaluate(() => [...document.querySelector('float-root').shadowRoot.querySelectorAll('.row:not([hidden]) .title')].map((e) => e.textContent));
const typeText = async (page, text) => {
  await page.bringToFront();
  await page.keyboard.type(text, { delay: 25 });
};

// --- Captures ---------------------------------------------------------------------------------
console.log('capturing…');
const shots = {};
shots.tabs = await capture('fallback');
shots.search = await capture('fallback', async (page) => {
  await typeText(page, 'design');
  // Local results first, then Google's suggestions are added below them.
  await page.waitForFunction(() => document.querySelector('float-root').shadowRoot.querySelectorAll('.row:not([hidden])').length >= 7, { timeout: 15000 }).catch(() => {});
  await sleep(1500);
});
shots.bangYt = await capture('fallback', async (page) => {
  await typeText(page, '!yt lofi beats');
  await sleep(600);
});
shots.bangTrailing = await capture('fallback', async (page) => {
  await typeText(page, 'async rust !gh');
  await sleep(600);
});
shots.scope = await capture('fallback&scope=tabs');
// Arrow down to the "Float options" row (the search row comes first), then Enter.
shots.options = await capture('fallback', async (page) => {
  await typeText(page, 'float options');
  await sleep(500);
  const at = (await rowTitles(page)).indexOf('Float options');
  if (at < 0) throw new Error('no Float options row');
  for (let i = 0; i < at; i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await sleep(700);
});
shots.darkRoadmap = await capture('fallback', async (page) => {
  await typeText(page, 'roadmap');
  await sleep(1200);
});
await settings({ theme: 'light' });
await sleep(400);
shots.lightRoadmap = await capture('fallback', async (page) => {
  await typeText(page, 'roadmap');
  await sleep(1200);
});
await settings({ theme: 'auto' });

await browser.close();
server.close();
try {
  rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
} catch {
  // The browser may still hold files; the temp dir is disposable.
}

// --- Compositions -------------------------------------------------------------------------------
mkdirSync(OUT, { recursive: true });
const grain = `url("data:image/svg+xml;utf8,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}")`;
const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:100%;height:100%}
body{font:16px/1.4 system-ui,'Segoe UI Variable Text','Segoe UI',Inter,-apple-system,sans-serif;color:#fff;position:relative;overflow:hidden}
.grain{position:absolute;inset:0;background-image:${grain};opacity:.09;mix-blend-mode:overlay;pointer-events:none}
.bg{position:absolute;inset:0}
.dark{background:
  radial-gradient(1100px 650px at 12% -8%, rgba(91,61,245,.95), transparent 62%),
  radial-gradient(900px 700px at 96% 18%, rgba(192,38,211,.75), transparent 58%),
  radial-gradient(1200px 800px at 55% 118%, rgba(14,165,233,.7), transparent 60%),
  #0a0a18}
.light{background:
  radial-gradient(900px 600px at 10% 0%, rgba(125,211,252,.95), transparent 60%),
  radial-gradient(800px 700px at 98% 25%, rgba(244,114,182,.8), transparent 58%),
  radial-gradient(1000px 700px at 50% 120%, rgba(253,186,116,.9), transparent 60%),
  #eef2ff}
.shot{position:absolute;filter:drop-shadow(0 44px 80px rgba(80,50,230,.55)) drop-shadow(0 8px 26px rgba(0,0,0,.45))}
.lightshot{filter:drop-shadow(0 40px 70px rgba(120,80,200,.35)) drop-shadow(0 6px 20px rgba(0,0,0,.18))}
.win{position:absolute;border-radius:18px 18px 0 0;background:rgba(14,14,30,.5);border:1px solid rgba(255,255,255,.14);border-bottom:0;backdrop-filter:blur(28px);overflow:hidden;box-shadow:0 30px 90px rgba(0,0,0,.35)}
.win .bar{height:54px;display:flex;align-items:center;gap:9px;padding:0 20px;background:rgba(255,255,255,.05);border-bottom:1px solid rgba(255,255,255,.08)}
.dot{width:13px;height:13px;border-radius:50%}
.win .url{margin-left:22px;height:30px;flex:0 1 460px;border-radius:15px;background:rgba(255,255,255,.08)}
.win .body{padding:34px 40px;display:grid;grid-template-columns:1.35fr 1fr;gap:34px}
.win .img{height:330px;border-radius:14px;background:linear-gradient(135deg,rgba(120,140,255,.35),rgba(255,120,200,.22));position:relative;overflow:hidden}
.win .img:before{content:'';position:absolute;left:-6%;bottom:-30%;width:70%;height:90%;background:rgba(150,170,255,.35);transform:rotate(45deg)}
.win .img:after{content:'';position:absolute;left:34%;bottom:-48%;width:80%;height:110%;background:rgba(190,200,255,.3);transform:rotate(45deg)}
.line{height:14px;border-radius:7px;background:rgba(255,255,255,.12);margin-bottom:20px}
.cap{position:absolute;left:0;right:0;text-align:center;color:rgba(255,255,255,.82);font-size:21px;letter-spacing:.1px}
.cap b{color:#fff;font-weight:600}
kbd{display:inline-block;font:600 17px/1 system-ui,'Segoe UI',sans-serif;padding:6px 11px;border-radius:9px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28);box-shadow:0 2px 0 rgba(0,0,0,.35);margin:0 3px;color:#fff}
.tag{position:absolute;color:rgba(255,255,255,.9);font-size:19px;font-weight:600;letter-spacing:.2px;text-align:center}
.tag small{display:block;font-weight:400;font-size:15px;color:rgba(255,255,255,.62);margin-top:3px}
`;
const win = (style) => `<div class="win" style="${style}"><div class="bar"><span class="dot" style="background:#ff5f57"></span><span class="dot" style="background:#febc2e"></span><span class="dot" style="background:#28c840"></span><span class="url"></span></div><div class="body"><div class="img"></div><div>${'<div class="line" style="width:%"></div>'.repeat(0)}${[70, 100, 82, 100, 64, 92, 76, 100, 58]
  .map((w) => `<div class="line" style="width:${w}%"></div>`)
  .join('')}</div></div></div>`;
const shotEl = (s, style, extra = '') => `<img class="shot ${extra}" src="${s.src}" style="width:${s.w * (style.scale ?? 1)}px;left:${style.left}px;top:${style.top}px">`;

async function compose(name, width, height, html) {
  const b = await puppeteer.launch({ executablePath: browserPath, headless: true, defaultViewport: { width, height, deviceScaleFactor: 2 } });
  const p = await b.newPage();
  await p.setContent(`<!doctype html><meta charset=utf-8><style>${BASE_CSS}</style><body>${html}</body>`, { waitUntil: 'load' });
  await sleep(300);
  const png = await p.screenshot({ type: 'webp', quality: 92 });
  writeFileSync(join(OUT, name), png);
  await b.close();
  console.log('wrote', name, (png.length / 1024).toFixed(0) + ' KB');
}
const center = (s, scale, W) => (W - s.w * scale) / 2;

// 1. hero: tab list over a page, like the HUD one.
{
  const W = 1600;
  const H = 940;
  const sc = 1.12;
  await compose(
    'hero.webp',
    W,
    H,
    `<div class="bg dark"></div>${win('left:130px;right:130px;top:250px;bottom:-40px;opacity:.9')}
     ${shotEl(shots.tabs, { scale: sc, left: center(shots.tabs, sc, W), top: 56 })}
     <div class="grain"></div>
     <div class="cap" style="bottom:34px">Press <kbd>Alt</kbd><kbd>T</kbd> on any page. It opens instantly and never gets in the way.</div>`,
  );
}

// 2. search: local results plus Google suggestions.
{
  const W = 1600;
  const H = 860;
  const sc = 1.12;
  await compose(
    'search.webp',
    W,
    H,
    `<div class="bg dark"></div>${win('left:130px;right:130px;top:330px;bottom:-40px;opacity:.85')}
     ${shotEl(shots.search, { scale: sc, left: center(shots.search, sc, W), top: 70 })}
     <div class="grain"></div>
     <div class="cap" style="bottom:34px">Your <b>tabs</b>, <b>bookmarks</b> and <b>history</b>, then Google's <b>suggestions</b>, all in one box.</div>`,
  );
}

// 3. bangs: two panels.
{
  const W = 1600;
  const sc = 1.15;
  const gap = 130;
  const top1 = 80;
  const top2 = top1 + shots.bangYt.h * sc + gap;
  const H = Math.ceil(top2 + shots.bangTrailing.h * sc + 150);
  await compose(
    'bangs.webp',
    W,
    H,
    `<div class="bg dark"></div>
     ${shotEl(shots.bangYt, { scale: sc, left: center(shots.bangYt, sc, W), top: top1 })}
     <div class="tag" style="left:0;right:0;top:${top1 + shots.bangYt.h * sc + 26}px">Start with a bang<small>!yt lofi beats: it becomes a chip, and the search goes straight to YouTube</small></div>
     ${shotEl(shots.bangTrailing, { scale: sc, left: center(shots.bangTrailing, sc, W), top: top2 })}
     <div class="tag" style="left:0;right:0;top:${top2 + shots.bangTrailing.h * sc + 26}px">…or end with one<small>async rust !gh: the same, from the end of what you type</small></div>
     <div class="grain"></div>`,
  );
}

// 4. scopes + options, side by side.
{
  const W = 1600;
  const sc = 0.98;
  const left = 36;
  const right = W - 36 - shots.options.w * sc;
  const top = 80;
  const H = Math.ceil(Math.max(shots.scope.h, shots.options.h) * sc + top + 150);
  await compose(
    'modes.webp',
    W,
    H,
    `<div class="bg dark"></div>
     ${shotEl(shots.scope, { scale: sc, left, top })}
     ${shotEl(shots.options, { scale: sc, left: right, top })}
     <div class="tag" style="left:${left}px;width:${shots.scope.w * sc}px;top:${top + Math.max(shots.scope.h, shots.options.h) * sc + 28}px">Search just tabs, bookmarks or history<small>Bind a key to each in the browser's shortcut settings</small></div>
     <div class="tag" style="left:${right}px;width:${shots.options.w * sc}px;top:${top + Math.max(shots.scope.h, shots.options.h) * sc + 28}px">Settings live in the palette<small>Search “Float options”: no separate page</small></div>
     <div class="grain"></div>`,
  );
}

// 5. light and dark.
{
  const W = 1600;
  const sc = 0.98;
  const top = 80;
  const h = Math.max(shots.darkRoadmap.h, shots.lightRoadmap.h) * sc;
  const H = Math.ceil(top + h + 150);
  await compose(
    'themes.webp',
    W,
    H,
    `<div class="bg dark" style="right:50%"></div><div class="bg light" style="left:50%"></div>
     ${shotEl(shots.darkRoadmap, { scale: sc, left: 36, top })}
     ${shotEl(shots.lightRoadmap, { scale: sc, left: W - 36 - shots.lightRoadmap.w * sc, top }, 'lightshot')}
     <div class="tag" style="left:36px;width:${shots.darkRoadmap.w * sc}px;top:${top + h + 28}px">Follows your browser's dark mode<small>or force light or dark</small></div>
     <div class="tag" style="left:${W - 36 - shots.lightRoadmap.w * sc}px;width:${shots.lightRoadmap.w * sc}px;top:${top + h + 28}px;color:#1b1b2f">…and every color is yours to change<small style="color:rgba(27,27,47,.6)">any CSS color, right in the options</small></div>
     <div class="grain"></div>`,
  );
}
