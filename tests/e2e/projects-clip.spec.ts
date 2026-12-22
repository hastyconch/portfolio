import { test, expect, type Page } from '@playwright/test';

// Idea 2 (audit-final): each case study can play a short clip of the product in use, laid over
// the cover. The cover stays the largest paint; the clip loads only on demand.
const CLIPS = [
  'gamedev-knowledge-base',
  'design-knowledge-base',
  'agentic-dev-knowledge-base',
  'claude-trading-desk',
  'greenhorn-quest',
  'sleigh-far',
  'felt-and-tiles',
  'billable',
];

const clipRequests = (page: Page) => {
  const urls: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/clips/')) urls.push(r.url());
  });
  return urls;
};

test('a narrow screen never fetches the clip until asked, then plays and pauses it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const urls = clipRequests(page);
  await page.goto('/projects/greenhorn-quest/');
  await page.waitForLoadState('load');
  await page.waitForTimeout(1500);
  expect(urls, 'no clip before a click').toHaveLength(0);

  const box = await page.locator('.pa-screen').boundingBox();
  const btn = page.locator('.cc-btn');
  await expect(btn).toBeVisible();
  await expect(btn).toHaveText('Play the clip');
  await btn.click();
  await expect(btn).toHaveText('Pause the clip');
  await expect(page.locator('img.cc-media')).toHaveJSProperty('complete', true);
  expect(urls).toHaveLength(1);
  // Same box: the clip covers the cover exactly, and nothing moves.
  const clipBox = await page.locator('img.cc-media').boundingBox();
  expect(clipBox).toEqual(box);
  expect(await page.locator('.pa-screen').boundingBox()).toEqual(box);

  // Keyboard: Enter on the focused button pauses it on the frame it reached.
  await btn.focus();
  await page.keyboard.press('Enter');
  await expect(btn).toHaveText('Play the clip');
  await expect(page.locator('img.cc-media')).toBeHidden();
  await expect(page.locator('canvas.cc-media')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(btn).toHaveText('Pause the clip');
  await expect(page.locator('img.cc-media')).toBeVisible();
});

test('a wide screen that allows motion autoplays after load; reduced motion does not', async ({
  browser,
}) => {
  const wide = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'no-preference',
  });
  const p1 = await wide.newPage();
  await p1.goto('/projects/design-knowledge-base/');
  await expect(p1.locator('.cc-btn')).toHaveText('Pause the clip', { timeout: 8000 });
  // The cover is still the page's first, high-priority image.
  await expect(p1.locator('.pa-screen > img').first()).toHaveAttribute('fetchpriority', 'high');
  await wide.close();

  const calm = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  const p2 = await calm.newPage();
  const urls = clipRequests(p2);
  await p2.goto('/projects/design-knowledge-base/');
  await p2.waitForLoadState('load');
  await p2.waitForTimeout(2500);
  await expect(p2.locator('.cc-btn')).toHaveText('Play the clip');
  expect(urls).toHaveLength(0);
  await calm.close();
});

test('without JavaScript the cover stands alone', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/projects/felt-and-tiles/');
  await expect(page.locator('.pa-screen > img').first()).toBeVisible();
  await expect(page.locator('.cc-btn')).toBeHidden();
  await ctx.close();
});

for (const slug of CLIPS) {
  test(`${slug}: the clip exists and "What it does" leads with three`, async ({
    page,
    request,
  }) => {
    await page.goto(`/projects/${slug}/`);
    const src = await page.locator('cover-clip').getAttribute('data-src');
    expect(src).toBe(`/clips/${slug}.webp`);
    const res = await request.get(src!);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('image/webp');
    expect((await res.body()).length, 'clip within 600 KB').toBeLessThanOrEqual(600 * 1024);
    expect(await page.locator('cover-clip').getAttribute('data-alt')).toBeTruthy();

    await expect(page.locator('#features > .cs-features > li')).toHaveCount(3);
    const more = page.locator('#features details.cs-more');
    if (await more.count()) {
      await expect(more.locator('li').first()).toBeHidden();
      await more.locator('summary').click();
      await expect(more.locator('li').first()).toBeVisible();
    }
  });
}
