import { req } from '../lib/registry.mjs';

req('R101', 'The open-palette command on a web page shows the overlay above the page with the input focused.', async (t) => {
  const { page, tabId } = await t.open(t.server.url('/p/Home'));
  const ov = await t.overlay(page);
  t.equal(await ov.isOpen(), false, 'closed before the command');
  await t.command('open-palette', tabId);
  await t.waitFor(() => ov.isOpen(), { what: 'overlay open' });
  t.ok(await ov.focused(), 'input is focused');
  // Above the page: it's in the top layer.
  t.ok(await page.evaluate(() => document.querySelector('float-root').matches(':popover-open')));
});

req('R102', 'With nothing typed, the palette lists up to 8 open tabs, most recently used first, leaving out the tab it was opened from.', async (t) => {
  let origin;
  for (let i = 1; i <= 10; i++) {
    origin = await t.open(t.server.url(`/p/Tab${i}`));
    await t.sleep(30);
  }
  const ov = await t.overlay(origin.page);
  await t.command('open-palette', origin.tabId);
  const titles = await ov.waitTitles((x) => x.length > 0, 'rows').then(() => ov.titles());
  t.deepEqual(titles, ['Tab9', 'Tab8', 'Tab7', 'Tab6', 'Tab5', 'Tab4', 'Tab3', 'Tab2']);
});

/** Keeps the CDP session open: the override ends with it. Makes the page's `devicePixelRatio` `dpr`, as moving the window to another display does. `width` must differ each time so a resize fires. */
async function setDisplayScale(page, dpr, width) {
  const cdp = await page.createCDPSession();
  await cdp.send('Emulation.setDeviceMetricsOverride', { width, height: 700, deviceScaleFactor: dpr, mobile: false });
}
/** The unzoom factor on the palette's host: 1 at 100% browser zoom, whatever the display's scale. */
const unzoomFactor = (page) => page.evaluate(() => Number(document.querySelector('float-root').style.getPropertyValue('--float-zoom')));

req('R119', 'Moving the browser to a display with another scale while the overlay is open keeps the overlay the same size.', async (t) => {
  const { page, tabId } = await t.open(t.server.url('/p/Home'));
  const ov = await t.overlay(page);
  await setDisplayScale(page, 1, 900);
  await t.command('open-palette', tabId);
  await t.waitFor(() => ov.isOpen(), { what: 'overlay open' });
  t.equal(await unzoomFactor(page), 1, 'the browser is at 100% zoom');

  // The move: the scale doubles, the browser's zoom doesn't change.
  await page.evaluate(() => addEventListener('resize', () => (window.resized = true)));
  await setDisplayScale(page, 2, 800);
  await t.waitFor(() => page.evaluate(() => window.resized === true), { what: 'the page resized' });
  t.equal(await page.evaluate(() => devicePixelRatio), 2, 'the display scale changed');
  await t.waitFor(async () => (await unzoomFactor(page)) === 1, { what: 'the overlay keeps its size' });
  t.equal(await unzoomFactor(page), 1);
});
