import { test, expect, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// WO-013: the Music story, song pages, the shared lyrics annotator and click-to-load players.
const CONTENT = join(process.cwd(), 'src/content');
const [music] = JSON.parse(readFileSync(join(CONTENT, 'music.json'), 'utf8')) as {
  story: string[];
  collaborator: { name: string; named: boolean };
  status: 'ready' | 'placeholder';
}[];
const songIds = readdirSync(join(CONTENT, 'songs'))
  .filter((f) => f.endsWith('.md'))
  // Features ("Appears on") have no song page.
  .filter((f) => !/^feature: true$/m.test(readFileSync(join(CONTENT, 'songs', f), 'utf8')))
  .map((f) => f.replace(/\.md$/, ''))
  .sort();
const THIRD_PARTY = /spotify|youtube/i;
const songFile = (id: string) => readFileSync(join(CONTENT, 'songs', `${id}.md`), 'utf8');
const titleOf = (id: string) => /^title: (['"])(.+)\1$/m.exec(songFile(id))?.[2] ?? id;
const escape = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// A song's first lyric line (long enough not to collide with other copy), if it has lyrics.
const firstLine = (id: string) => /'line': '(.{16,}?)'/.exec(songFile(id))?.[1];

// WO-018: a frame-by-frame probe of the song art. Each animation frame records every rendered,
// non-transparent sleeve (.sa): which panel it's in, whether its cover image is loaded, and how far
// the record's slide-out has run. Installed before any page script so it sees the first frame.
type ArtFrame = {
  selected: string | null;
  shown: { panel: string | null; ready: boolean; slide: number | null }[];
};
const probeArt = () => {
  const w = window as unknown as { __art: ArtFrame[] };
  w.__art = [];
  const tick = () => {
    const sel = document.querySelector('#music [role="tab"][aria-selected="true"]');
    w.__art.push({
      selected: sel?.getAttribute('aria-controls') ?? null,
      shown: [...document.querySelectorAll<HTMLElement>('.sa')]
        .filter((sa) => sa.offsetParent && Number(getComputedStyle(sa).opacity) > 0)
        .map((sa) => {
          const img = sa.querySelector('img');
          const slide = sa.querySelector('.sa-vinyl')?.getAnimations()[0];
          return {
            panel: sa.closest('[role="tabpanel"]')?.id ?? null,
            ready: !img || (img.complete && img.naturalWidth > 0),
            slide: slide ? Number(slide.currentTime) : null,
          };
        }),
    });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
const artFrames = (page: Page) =>
  page.evaluate(() => (window as unknown as { __art: ArtFrame[] }).__art);
// Covers arrive late (as on a slow network), so any frame drawn before them would show.
const slowCovers = (page: Page) =>
  page.route(/\/_astro\/.+\.(webp|avif|png|jpe?g)$/, async (r) => {
    await new Promise((done) => setTimeout(done, 500));
    await r.continue();
  });
// A sleeve that is shown is the selected song's, with its cover loaded, and its record starts
// sliding as it appears (not before, behind a stand-in).
const expectCleanFrames = (frames: ArtFrame[], tabs: boolean) => {
  expect(frames.length).toBeGreaterThan(10);
  let prev: string | null | undefined;
  for (const [i, f] of frames.entries()) {
    expect(f.shown.length, `frame ${i}: sleeves shown`).toBeLessThanOrEqual(1);
    const [art] = f.shown;
    if (art) {
      expect(art.ready, `frame ${i}: cover shown before it loaded`).toBe(true);
      if (tabs) expect(art.panel, `frame ${i}: another song's art`).toBe(f.selected);
      // The first frame a sleeve appears on: its record has only just started.
      if (prev !== art.panel && art.slide !== null)
        expect(art.slide, `frame ${i}: record slid before the cover showed`).toBeLessThan(100);
    }
    prev = art ? art.panel : undefined;
  }
};

// Songs whose lyrics carry at least one annotation (the annotator test needs one to open).
const annotated = songIds.filter((id) =>
  /note:/.test(readFileSync(join(CONTENT, 'songs', `${id}.md`), 'utf8')),
);

test.describe('music', () => {
  test('story renders from content', async ({ page }) => {
    await page.goto('/');
    const story = page.locator('#music [data-story]');
    const paragraphs = story.locator('.mu-story-lead, .mu-story-p');
    await expect(paragraphs).toHaveCount(music.story.length);
    // WO-022: no sentence that only describes the UI.
    await expect(story).not.toContainText(/Below are the songs/i);

    const { name, named } = music.collaborator;
    if (named) {
      for (const [i, text] of music.story.entries())
        await expect(paragraphs.nth(i)).toHaveText(text);
      if (music.story.join(' ').includes(name)) await expect(story).toContainText(name);
    } else {
      // Unnamed collaborator: the name appears nowhere in the section, only "a friend".
      await expect(page.locator('#music')).not.toContainText(name);
    }
    if (music.status === 'placeholder') await expect(story.locator('.ln-ph')).toBeVisible();
  });

  test('home shows a lyrics call-out', async ({ page }) => {
    await page.goto('/');
    const section = page.locator('#music');
    // No lyric lines on the home page: they live on the song pages.
    await expect(section.locator('details.ly-d, .mu-excerpt, blockquote')).toHaveCount(0);
    for (const id of songIds) {
      const line = firstLine(id);
      if (line) await expect(section).not.toContainText(line);
    }
    // Each song's panel has one call-out, and it is that song's one link to its page.
    for (const id of songIds) {
      await page.locator(`#mu-tab-${id}`).click();
      const call = page.locator(`#mu-panel-${id} .mu-call`);
      await expect(call).toHaveCount(1);
      await expect(call).toBeVisible();
      const link = call.getByRole('link');
      await expect(link).toHaveCount(1);
      await expect(link).toHaveAttribute('href', `/music/${id}/`);
      await expect(link).toHaveAccessibleName(new RegExp(`^Read .+\\s?: ${escape(titleOf(id))}$`));
    }
    // The whole card is the target: a click by its arrow (not on the text) opens the song page.
    const last = songIds[songIds.length - 1];
    const card = page.locator(`#mu-panel-${last} .mu-call`);
    const box = await card.boundingBox();
    await card.click({ position: { x: (box?.width ?? 40) - 24, y: (box?.height ?? 40) / 2 } });
    await expect(page).toHaveURL(new RegExp(`/music/${last}/$`));
  });

  test('tab switch shows only the selected song art', async ({ page }) => {
    await page.addInitScript(probeArt);
    await page.goto('/');
    const tabs = page.locator('#music [role="tab"]');
    await expect(page.locator('#music [role="tabpanel"]:visible .sa')).toHaveAttribute(
      'data-state',
      'in',
    );
    await slowCovers(page);
    // Fast switching with the mouse, then the keyboard, while covers are still on their way.
    await tabs.nth(1).click();
    await tabs.nth(2).click();
    await page.waitForTimeout(150);
    await tabs.nth(1).click();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('End');
    await page.waitForTimeout(100);
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    const panel = page.locator('#music [role="tabpanel"]:visible');
    await expect(panel.locator('.sa')).toHaveAttribute('data-state', 'in');
    await page.waitForTimeout(200);
    expectCleanFrames(await artFrames(page), true);
  });

  test('song page shows cover and record together', async ({ page }) => {
    await page.addInitScript(probeArt);
    await slowCovers(page);
    await page.goto(`/music/${songIds[0]}/`);
    await expect(page.locator('.sa')).toHaveAttribute('data-state', 'in');
    // Next song, then back and forward.
    await page.locator('a[rel="next"]').click();
    await expect(page.locator('.sa')).toHaveAttribute('data-state', 'in');
    await page.waitForTimeout(200);
    expectCleanFrames(await artFrames(page), false);
    await page.goBack();
    await expect(page.locator('.sa')).toHaveAttribute('data-state', 'in');
    await page.goForward();
    await expect(page.locator('.sa')).toHaveAttribute('data-state', 'in');
    await page.waitForTimeout(200);
    expectCleanFrames(await artFrames(page), false);
  });

  test('section links every song to its page', async ({ page }) => {
    await page.goto('/');
    for (const id of songIds) {
      await expect(page.locator(`#music a[href="/music/${id}/"]`)).toHaveCount(1);
    }
    // The first song's link is in the open tab panel and leads to the song page.
    await page.locator(`#music a[href="/music/${songIds[0]}/"]`).click();
    await expect(page).toHaveURL(new RegExp(`/music/${songIds[0]}/$`));
    await expect(page.locator('h1')).toBeVisible();
  });

  test('annotator is keyboard operable on song pages', async ({ page }) => {
    test.skip(annotated.length === 0, 'No song has annotated lyrics yet (owner content pending).');
    // The full lyrics and annotations live on the song pages; the home page shows an excerpt.
    for (const route of annotated.map((id) => `/music/${id}/`)) {
      await page.goto(route);
      const line = page.locator('details.ly-d:visible').first();
      const summary = line.locator('summary');
      const note = line.locator('.ly-note');

      // Enter opens the note and moves focus into it; Esc closes it and returns focus to the line.
      await summary.focus();
      await page.keyboard.press('Enter');
      await expect(line).toHaveAttribute('open', '');
      await expect(note).toBeVisible();
      await expect(note).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(line).not.toHaveAttribute('open', '');
      await expect(summary).toBeFocused();

      // Space opens it too; the Close button returns focus the same way.
      await page.keyboard.press(' ');
      await expect(note).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(line.locator('[data-close]')).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(line).not.toHaveAttribute('open', '');
      await expect(summary).toBeFocused();
    }
  });

  test('players load only on click', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', (r) => {
      if (THIRD_PARTY.test(new URL(r.url()).hostname)) requests.push(r.url());
    });
    // Never reach the real services from the test run.
    await page.route(
      (u) => THIRD_PARTY.test(u.hostname),
      (r) => r.abort(),
    );

    const visit = async (p: Page, route: string) => {
      await p.goto(route);
      await p.waitForLoadState('networkidle');
      await expect(p.locator('iframe')).toHaveCount(0);
    };
    for (const route of ['/', ...songIds.map((id) => `/music/${id}/`)]) {
      await visit(page, route);
      expect(requests, `third-party requests before any click on ${route}`).toEqual([]);
    }

    // On a song page, a player button (once the owner adds links) loads its iframe on click.
    await visit(page, `/music/${songIds[0]}/`);
    const play = page.locator('button.pl-play[data-src]');
    if ((await play.count()) === 0) {
      // Placeholder songs: no player to load yet, so each service shows its "coming" state.
      await expect(page.locator('.pl-play.is-soon')).toHaveCount(2);
      return;
    }
    const title = await play.first().getAttribute('data-title');
    await play.first().click();
    await expect(page.locator(`iframe[title="${title}"]`)).toBeVisible();
    await expect.poll(() => requests.length).toBeGreaterThan(0);
  });
});

test('music lists features under Appears on, with a player and no page', async ({ page }) => {
  await page.goto('/');
  const feat = page.locator('#music .mu-feat');
  await expect(feat.getByRole('heading', { name: 'Appears on' })).toBeVisible();
  await expect(feat).toContainText('Lonely');
  await expect(feat.locator('button.pl-play')).not.toHaveCount(0);
  await expect(page.locator('#music a[href="/music/lonely/"]')).toHaveCount(0);
  const res = await page.request.get('/music/lonely/');
  expect(res.status()).toBe(404);
});

// WO-022: the layout of the Music section (tracklist beside the panel, heading, phone strip),
// the quieter players and the song kept in the URL. WO-026: one cover per screen on phones, a
// lighter story lead, one control per service, deep-link focus, tablist orientation and no-JS.
type Box = { top: number; bottom: number; left: number; right: number };
const box = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el): Box => {
    const r = el.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
  });
// Jump to the section, then measure. Positions are taken from the section's top (all in one go,
// so a scroll that settles in between can't skew them), as if the section sat right under the
// header: the anchor offset (liner.css, WO-023) doesn't change the result.
const jumpToMusic = async (page: Page) => {
  // Phase 15: the album leads the section, so the song tracklist is measured from "Earlier songs".
  await page.locator('#music-songs').evaluate((el) => el.scrollIntoView());
};
const measureMusic = (page: Page, selectors: string[]) =>
  page.evaluate((sels) => {
    const header =
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ln-header')) || 0;
    const top = document.getElementById('music-songs')?.getBoundingClientRect().top ?? 0;
    return sels.map((s) => {
      const r = document.querySelector(s)?.getBoundingClientRect();
      if (!r) throw new Error(`no ${s}`);
      const y = header - top;
      return { top: r.top + y, bottom: r.bottom + y, left: r.left, right: r.right, header };
    });
  }, selectors);
const selectedTabs = (page: Page) => page.locator('#music [role="tab"][aria-selected="true"]');
const tabIds = (page: Page) =>
  page
    .locator('#music [role="tab"]')
    .evaluateAll((ts) => ts.map((t) => t.getAttribute('data-song') ?? ''));

test('music tracklist beside the panel', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Laptop layout (1440 × 900).');
  await page.goto('/');
  await jumpToMusic(page);
  const vh = page.viewportSize()?.height ?? 900;
  const [title, list, panel, sleeve] = await measureMusic(page, [
    '#music .mu-earlier',
    '#music [role="tablist"]',
    '#music [role="tabpanel"]:not([hidden])',
    '#music [role="tabpanel"]:not([hidden]) .sa',
  ]);
  // The title, the whole tracklist and the top of the sleeve are above the fold.
  expect(title.top).toBeGreaterThanOrEqual(title.header);
  expect(list.bottom).toBeLessThanOrEqual(vh);
  expect(sleeve.top).toBeLessThan(vh - 100);
  // The list is to the right of the panel, the two aligned to the top.
  expect(list.left).toBeGreaterThanOrEqual(panel.right);
  expect(Math.abs(list.top - panel.top)).toBeLessThanOrEqual(2);
  // One column of rows, with no number badge over the covers.
  const lefts = await page
    .locator('#music [role="tab"]')
    .evaluateAll((ts) => ts.map((t) => t.getBoundingClientRect().left));
  expect(new Set(lefts).size).toBe(1);
  await expect(page.locator('#music .mu-tab-art .ln-num')).toHaveCount(0);
  // Switching songs doesn't move anything above the panel (measured from the section's top).
  const above = () =>
    page.evaluate(() => {
      const top = (s: string) => document.querySelector(s)?.getBoundingClientRect().top ?? 0;
      return [top('#music .mu-earlier'), top('#music [role="tablist"]')].map(
        (t) => t - top('#music-songs'),
      );
    });
  const before = await above();
  await page.locator('#music [role="tab"]').last().click();
  expect(await above()).toEqual(before);
});

test('music heading matches sections', async ({ page }) => {
  await page.goto('/');
  const style = (sel: string) =>
    page.locator(sel).evaluate((el) => {
      const s = getComputedStyle(el);
      return { size: s.fontSize, family: s.fontFamily, weight: s.fontWeight };
    });
  const music = await style('#music-h');
  expect(music).toEqual(await style('#projects-h'));
  await expect(page.locator('#music-h')).toHaveText('Music');
  await expect(page.locator('#music-h')).not.toHaveClass(/\blabel\b/);
  // WO-026: the story's first line is lighter than the title, so "Music" leads.
  const lead = await style('#music .mu-story-lead');
  expect(Number(lead.weight)).toBeLessThan(Number(music.weight));
  expect(parseFloat(lead.size)).toBeLessThan(parseFloat(music.size));
});

// WO-030: the title leads, the call-out reads as a link, names are clean, the pager is flush.
const rootPx = (page: Page, token: string) =>
  page.evaluate((t) => {
    const probe = document.createElement('div');
    probe.style.fontSize = `var(${t})`;
    document.body.append(probe);
    const px = parseFloat(getComputedStyle(probe).fontSize);
    probe.remove();
    return px;
  }, token);
const fontPx = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));

test('music heading leads', async ({ page }, info) => {
  await page.goto('/');
  const title = await fontPx(page, '#music-h');
  const lead = await fontPx(page, '#music .mu-story-lead');
  expect(lead).toBeLessThan(title);
  // A dek: at most --text-lg on laptops, --text-md on phones.
  const cap = await rootPx(page, info.project.name === 'mobile' ? '--text-md' : '--text-lg');
  expect(lead).toBeLessThanOrEqual(cap);
  // Capped at the measure (60ch in its own font).
  const [width, measure] = await page.locator('#music .mu-story-lead').evaluate((el) => {
    const probe = document.createElement('span');
    probe.style.cssText = 'position: absolute; width: 60ch';
    el.append(probe);
    const m = probe.getBoundingClientRect().width;
    probe.remove();
    return [el.getBoundingClientRect().width, m];
  });
  expect(width).toBeLessThanOrEqual(measure + 1);
});

test('music call-out is a link', async ({ page }) => {
  await page.goto('/');
  const panel = '#music .mu-panel:not([hidden])';
  const call = await fontPx(page, `${panel} .mu-call-a`);
  expect(call).toBeLessThan(await fontPx(page, `${panel} .mu-title`));
  const weight = await page
    .locator(`${panel} .mu-call-a`)
    .evaluate((el) => Number(getComputedStyle(el).fontWeight));
  expect(weight).toBeLessThanOrEqual(600);
});

// Every link, button and tab name in an ARIA snapshot, checked for a space before a colon. (A
// node with children is quoted: - 'link "Name":'.)
const strayNames = async (page: Page, selector: string) => {
  const snap = await page.locator(selector).ariaSnapshot();
  const names = [...snap.matchAll(/^\s*- '?(?:link|button|tab|tabpanel|article) "([^"]*)"/gm)].map(
    (m) => m[1],
  );
  expect(names.length, `named controls in ${selector}`).toBeGreaterThan(0);
  return names.filter((n) => /\s:/.test(n));
};

test('music names have no stray space', async ({ page }) => {
  await page.goto('/');
  for (const id of await tabIds(page)) {
    await page.locator(`#mu-tab-${id}`).click();
    expect(await strayNames(page, '#music'), `Music with ${id} selected`).toEqual([]);
    await expect(page.locator(`#mu-panel-${id} a[data-song-link]`)).toHaveAccessibleName(
      new RegExp(`^Read [^:]*\\S: ${escape(titleOf(id))}$`),
    );
  }
  for (const id of songIds) {
    await page.goto(`/music/${id}/`);
    expect(await strayNames(page, 'main'), `/music/${id}/`).toEqual([]);
  }
});

test('music pager aligns', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Laptop layout (1440 × 900).');
  // A song with a previous track (the pager's first link is then "Previous track").
  for (const id of songIds) {
    await page.goto(`/music/${id}/`);
    if ((await page.locator('a.sg-pg[rel="prev"]').count()) > 0) break;
  }
  const edges = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.sg-pg')].map((a) => {
      const range = document.createRange();
      range.selectNodeContents(a.querySelector('.sg-pg-k')!);
      const text = range.getBoundingClientRect();
      const rule = a.getBoundingClientRect();
      return {
        label: text.width ? (a.querySelector('.sg-pg-k')?.textContent ?? '') : '',
        textLeft: text.left,
        textRight: text.right,
        ruleLeft: rule.left,
        ruleRight: rule.right,
        next: a.classList.contains('sg-pg-next'),
        border: getComputedStyle(a).borderTopWidth,
      };
    }),
  );
  const [prev, next] = edges;
  expect(prev.label).toBe('Previous song');
  expect(parseFloat(prev.border)).toBeGreaterThan(0);
  expect(Math.abs(prev.textLeft - prev.ruleLeft)).toBeLessThanOrEqual(1);
  // The next link is right-aligned: flush with the right end of its rule.
  expect(next.next).toBe(true);
  expect(Math.abs(next.textRight - next.ruleRight)).toBeLessThanOrEqual(1);
});

test('music phone strip shows the panel', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'Phone layout (375 × 812).');
  await page.goto('/');
  await jumpToMusic(page);
  const tabs = page.locator('#music [role="tab"]');
  // One row of covers, at most 160px tall.
  const strip = await box(page, '#music [role="tablist"]');
  expect(strip.bottom - strip.top).toBeLessThanOrEqual(160);
  const rows = await tabs.evaluateAll((ts) => ts.map((t) => t.getBoundingClientRect().top));
  expect(new Set(rows).size).toBe(1);
  // The hard case: the strip at the bottom of the screen, so the panel is below the fold.
  await page
    .locator('#music [role="tablist"]')
    .evaluate((el) => el.scrollIntoView({ block: 'end' }));
  const sixth = tabs.nth(5);
  await sixth.tap();
  await expect(sixth).toHaveAttribute('aria-selected', 'true');
  const id = await sixth.getAttribute('data-song');
  await expect(page.locator(`#mu-panel-${id} .mu-title`)).toBeInViewport();
  // No sideways scroll on the page itself.
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('music remembers the song', async ({ page }) => {
  await page.goto('/');
  const ids = await tabIds(page);
  const [, second, third] = ids;
  // Choosing a song replaces the URL's hash: no new history entry.
  const length = await page.evaluate(() => history.length);
  await page.locator(`#mu-tab-${second}`).click();
  await expect(page).toHaveURL(new RegExp(`/#song-${second}$`));
  await page.locator(`#mu-tab-${third}`).focus();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(new RegExp(`/#song-${third}$`));
  expect(await page.evaluate(() => history.length)).toBe(length);

  // Loading /#song-<id> selects it and lands on the section.
  await page.goto(`/#song-${second}`);
  await expect(selectedTabs(page)).toHaveAttribute('data-song', second);
  await expect(page.locator(`#mu-panel-${second}`)).toBeVisible();
  await expect(page.locator('#music-h')).toBeInViewport();

  // Back from the song's page shows it selected.
  await page.locator(`#mu-panel-${second} a[data-song-link]`).click();
  await expect(page).toHaveURL(new RegExp(`/music/${second}/$`));
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`/#song-${second}$`));
  await expect(selectedTabs(page)).toHaveAttribute('data-song', second);

  // The song page's "All songs" link comes back to the same song.
  await page.goto(`/music/${third}/`);
  const all = page.locator('.sg-back a');
  await expect(all).toHaveAttribute('href', `/#song-${third}`);
  await all.click();
  await expect(selectedTabs(page)).toHaveAttribute('data-song', third);
  await expect(page.locator(`#mu-panel-${third}`)).toBeVisible();

  // WO-026: a deep link moves the focus start point into Music (SC 2.4.3), so the first Tab
  // continues there rather than from the top of the page.
  const deep = ids.includes('misfits') ? 'misfits' : third;
  await page.goto(`/#song-${deep}`);
  await expect(selectedTabs(page)).toHaveAttribute('data-song', deep);
  await expect(page.locator('#music-h')).toBeInViewport();
  await page.keyboard.press('Tab');
  await expect(page.locator('#music :focus')).toHaveCount(1);
  // The section takes focus only for the jump.
  await expect(page.locator('#music')).not.toHaveAttribute('tabindex');
});

// WO-026: on phones the strip already shows the covers, so the panel doesn't repeat the selected
// one at full size (a small sleeve beside the title instead).
test('music phone shows one cover', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'Phone layout (375 × 812).');
  // The jump, with no smooth scroll to wait for.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#music-songs');
  await expect(page.locator('#music .mu-earlier')).toBeInViewport();
  const id = await selectedTabs(page).getAttribute('data-song');
  // Every rendering of the selected song's art on screen: its strip cover and its sleeve.
  const widths = await page.evaluate((song) => {
    const art = [
      ...document.querySelectorAll(`#mu-tab-${song} .mu-tab-art`),
      ...document.querySelectorAll(`#mu-panel-${song} .sa-art`),
    ];
    return art
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
      })
      .map((el) => el.getBoundingClientRect().width);
  }, id);
  expect(widths.length, 'the selected cover is on screen').toBeGreaterThan(0);
  // "Full size": wider than the 120px sleeve. At most one, and here none: the sleeve is small.
  expect(widths.filter((w) => w > 128).length).toBeLessThanOrEqual(1);
  const sleeve = await box(page, `#mu-panel-${id} .sa`);
  expect(sleeve.right - sleeve.left).toBeLessThanOrEqual(128);
  // The sleeve sits beside the title, with the record still peeking out.
  const title = await box(page, `#mu-panel-${id} .mu-title`);
  expect(title.left).toBeGreaterThanOrEqual(sleeve.right);
  await expect(page.locator(`#mu-panel-${id} .sa-vinyl`)).toBeVisible();
});

test('music tablist orientation and strip focus', async ({ page }, info) => {
  await page.goto('/');
  const list = page.locator('#music [role="tablist"]');
  const phone = info.project.name === 'mobile';
  await expect(list).toHaveAttribute('aria-orientation', phone ? 'horizontal' : 'vertical');
  // It follows the layout when the window changes size.
  await page.setViewportSize(phone ? { width: 1440, height: 900 } : { width: 375, height: 812 });
  await expect(list).toHaveAttribute('aria-orientation', phone ? 'vertical' : 'horizontal');
  await page.setViewportSize(phone ? { width: 375, height: 812 } : { width: 1440, height: 900 });
  await expect(list).toHaveAttribute('aria-orientation', phone ? 'horizontal' : 'vertical');
  if (!phone) return;

  // At 375 the focused tab, focus ring included, stays inside the strip.
  await jumpToMusic(page);
  await page.locator('#music [role="tab"]').first().focus();
  for (let n = 0; n < 3; n++) await page.keyboard.press('ArrowRight');
  const focused = page.locator('#music [role="tab"]:focus');
  await expect(focused).toHaveAttribute('aria-selected', 'true');
  await expect(focused).toHaveAttribute('data-song', (await tabIds(page))[3]);
  await expect
    .poll(() =>
      focused.evaluate((el) => {
        const strip = el.parentElement!.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        const ring = parseFloat(s.outlineWidth) + parseFloat(s.outlineOffset);
        return r.left - ring >= strip.left && r.right + ring <= strip.right;
      }),
    )
    .toBe(true);
  // Titles wrap rather than being cut, even with wider text spacing (WCAG 1.4.12) at 320.
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addStyleTag({
    content:
      '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }',
  });
  const cut = await page
    .locator('#music .mu-tab-t')
    .evaluateAll((ts) => ts.filter((t) => t.scrollHeight > t.clientHeight + 1).length);
  expect(cut).toBe(0);
});

test('music no-js shows every song', async ({ browser }, info) => {
  const ctx = await browser.newContext({
    javaScriptEnabled: false,
    viewport: info.project.use.viewport ?? { width: 1440, height: 900 },
  });
  const page = await ctx.newPage();
  await page.goto('/');
  const panels = page.locator('#music .mu-panel');
  await expect(panels).toHaveCount(songIds.length);
  for (const panel of await panels.all()) {
    await panel.scrollIntoViewIfNeeded();
    await expect(panel).toBeVisible();
    await expect(panel.locator('.mu-title')).toBeVisible();
    // Each service is a plain link to it (the player needs the script).
    await expect(panel.locator('button.pl-play')).toBeHidden();
    for (const link of await panel.locator('a.pl-link').all()) await expect(link).toBeVisible();
  }
  // The tabs need the script, so they are left out. WO-030: so are the tab roles: the panels are
  // plain articles, not tab panels without tabs.
  await expect(page.locator('#music [data-tabs]')).toBeHidden();
  await expect(page.locator('#music [role="tabpanel"], #music [role="tab"]')).toHaveCount(0);
  await expect(page.locator('#music [role="tablist"]')).toHaveCount(0);
  await expect(panels.first()).toHaveRole('article');
  await ctx.close();
});

test('music players', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#music');
  // Only the players that work: no "link coming" state on the home page.
  await expect(section.locator('.pl-play.is-soon')).toHaveCount(0);
  await expect(section).not.toContainText(/link coming/i);
  for (const id of await tabIds(page)) {
    await page.locator(`#mu-tab-${id}`).click();
    const buttons = page.locator(`#mu-panel-${id} button.pl-play`);
    for (const b of await buttons.all()) {
      // WO-026: no stray space before the colon.
      const kind = (await b.getAttribute('data-kind')) ?? '';
      const service = { spotify: 'Spotify', youtube: 'YouTube' }[kind] ?? kind;
      await expect(b).toHaveAccessibleName(`Play on ${service}: ${titleOf(id)}`);
      await expect(b).toHaveAccessibleDescription(/^Loads the \w+ player$/);
      await expect(b).not.toContainText(/Loads the/);
    }
    // One control per service: the player button, and no second "Open on" link beside it.
    const services = page.locator(`#mu-panel-${id} .pl-player`);
    for (const s of await services.all()) {
      await expect(s.getByRole('button').or(s.getByRole('link'))).toHaveCount(1);
    }
  }
  // The song page still shows every service.
  // Phase 15: only services with a real link render (no "link coming" tile).
  await page.goto(`/music/${songIds[0]}/`);
  expect(await page.locator('.pl-player').count()).toBeGreaterThanOrEqual(1);
  // WO-030: a service with no link yet says only that (no player that "loads on click").
  for (const id of songIds) {
    await page.goto(`/music/${id}/`);
    expect(await page.locator('.pl-player').count()).toBeGreaterThanOrEqual(1);
    for (const soon of await page.locator('.pl-play.is-soon').all()) {
      await expect(soon).toContainText('Link coming');
      await expect(soon).not.toContainText(/loads on click/i);
    }
  }
  await page.goto('/music/roadhouse/');
  await expect(page.locator('.sg')).not.toContainText(/loads on click/i);
});
