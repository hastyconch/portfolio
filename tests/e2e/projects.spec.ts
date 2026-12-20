import { test, expect } from '@playwright/test';

// Every project shows what it looks like, on its card and in its case study. A project without
// a screenshot shows a designed title mark: nothing on the site says "coming".
const CAPTURED = [
  'gamedev-knowledge-base',
  'design-knowledge-base',
  'greenhorn-quest',
  'felt-and-tiles',
  'billable',
];
const ORDER = [
  'gamedev-knowledge-base',
  'design-knowledge-base',
  'greenhorn-quest',
  'felt-and-tiles',
  'billable',
  'claude-trading-desk',
];

test.describe('projects show real screens', () => {
  test('the rail lists the six projects in order, each with a screen or a title mark', async ({
    page,
  }) => {
    await page.goto('/');
    const cards = page.locator('#rail > li');
    await expect(cards).toHaveCount(ORDER.length);
    for (let i = 0; i < ORDER.length; i++) {
      const card = cards.nth(i);
      await expect(card.locator('a.pc-link')).toHaveAttribute('href', `/projects/${ORDER[i]}/`);
      const art = card.locator('.pc-art');
      const shots = await art.locator('img').count();
      const mark = await art.locator('.pa-mark, .pa-flow').count();
      expect(shots + mark, `card ${i + 1} has no screen`).toBe(1);
    }
    // The trading desk's dashboard is behind a password: its card shows the demo-mode screen,
    // labelled as demo data.
    await expect(cards.last().locator('.pc-feat')).toHaveText('Demo data');
    await expect(page.locator('#rail')).not.toContainText(/coming|placeholder/i);
  });

  test('live sites link out; the trading desk shows no live link', async ({ page }) => {
    await page.goto('/');
    const live = page.locator('#rail .pc-live a[target=_blank]');
    await expect(live).toHaveText([/Open it/, /Open it/, /Play it/, /Play it/]);
    // Every card has a button: cards without a live site point at their case study.
    await expect(page.locator('#rail .pc-live a:not([target])')).toHaveText([
      /Play a room/,
      /See how it works/,
    ]);
    await expect(page.locator('#rail .pc-live a')).toHaveCount(6);
    for (const a of await live.all()) {
      await expect(a).toHaveAttribute('href', /^https:\/\/[a-z-]+\.pages\.dev$/);
      await expect(a).toHaveAttribute('target', '_blank');
      await expect(a).toHaveAttribute('rel', /noopener/);
    }
    for (const slug of [
      'greenhorn-quest',
      'felt-and-tiles',
      'gamedev-knowledge-base',
      'design-knowledge-base',
    ]) {
      await page.goto(`/projects/${slug}/`);
      await expect(page.locator('.cs-cta-a')).toHaveText(
        slug.endsWith('knowledge-base') ? /Open it/ : /Play it/,
      );
      await expect(page.locator('.cs-cta-a')).toHaveAttribute('href', `https://${slug}.pages.dev`);
    }
    await page.goto('/projects/claude-trading-desk/');
    await expect(page.locator('.cs-cta-a')).toHaveCount(0);
    await expect(page.locator('.cs-hero-cap')).toHaveText(
      'Demo data: the numbers shown are invented.',
    );
    await expect(page.locator('main')).not.toContainText(/coming|placeholder/i);
  });

  for (const slug of CAPTURED) {
    test(`${slug}: hero and gallery are real, loaded screenshots`, async ({ page }) => {
      await page.goto(`/projects/${slug}/`);
      const hero = page.locator('.cs-hero img:not(.cc-media)'); // the cover, not the clip over it
      await expect(hero).toHaveCount(1);
      await expect(hero).toHaveAttribute('alt', /\S/);
      await expect
        .poll(() => hero.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0))
        .toBe(true);

      const gallery = page.locator('.cs-shot img');
      const pixelArt = (await page.locator('.cs-shot-game').count()) > 0;
      const count = await gallery.count();
      expect(count).toBeGreaterThanOrEqual(2);
      expect(count).toBeLessThanOrEqual(5);
      for (let i = 0; i < count; i++) {
        const img = gallery.nth(i);
        await expect(img).toHaveAttribute('alt', /\S/);
        // Deferred until the reader nears it (DeferredShot), then the real image loads.
        await img.scrollIntoViewIfNeeded();
        await expect
          .poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 1))
          .toBe(true);
        // Responsive sizes, except pixel art, which ships as one small lossless 2x master.
        if (!pixelArt) await expect(img).toHaveAttribute('srcset', /\s\d+w/);
      }
      await expect(page.locator('.cs-shot figcaption')).toHaveCount(count);
    });
  }
});

// WO-019: a card's art grows into its case study's hero (a cross-document view transition). The
// two share the project id, and nothing else on a case study carries one, so the name the
// navigation gives them is never duplicated.
test('card art and case study hero share the project id for the morph', async ({ page }) => {
  await page.goto('/');
  const ids = await page
    .locator('#rail .pc-art[data-art]')
    .evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.art!));
  expect(ids.length).toBe(await page.locator('#rail > li').count());
  expect(new Set(ids).size).toBe(ids.length);
  await page.goto(`/projects/${ids[1]}/`);
  await expect(page.locator('#cs-art')).toHaveAttribute('data-art', ids[1]);
  await expect(page.locator('[data-art]')).toHaveCount(1);
});

// WO-021: one section per screen. On a laptop, a jump to Projects shows its heading and the first
// row of cards together, with the section's top meeting the nav.
test('projects is one pane', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'the pane is a laptop layout');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#projects');
  await expect
    .poll(() =>
      page.locator('#projects').evaluate((s) => Math.round(s.getBoundingClientRect().top)),
    )
    .toBe(60);
  const head = await page.locator('#projects-h').boundingBox();
  const card = await page.locator('#rail > li').first().boundingBox();
  expect(head!.y).toBeGreaterThanOrEqual(60);
  // From 1100px the first card is the feature tile, two rows tall: its screen starts in view.
  const art = await page.locator('#rail > li').first().locator('.pc-art').boundingBox();
  expect(art!.y + Math.min(art!.height, 300)).toBeLessThanOrEqual(900);
  expect(card!.y).toBeLessThan(900);
});

// WO-027: the stack hairline sits at the same height on every card in the rail, however much
// each card says above it (or however its stack wraps).
test('card lines align', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'phones show a list, not a rail');
  // the rail is 900 to 1099px; wider screens are a grid (next test)
  await page.setViewportSize({ width: 1000, height: 900 });
  await page.goto('/');
  await page.locator('#projects').evaluate((s) => s.scrollIntoView({ behavior: 'instant' }));
  const tops = await page.locator('#rail .pc-stack').evaluateAll((els) =>
    els
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.left < innerWidth && r.right > 0;
      })
      .map((e) => e.getBoundingClientRect().top),
  );
  expect(tops.length).toBeGreaterThanOrEqual(3);
  expect(Math.max(...tops) - Math.min(...tops), tops.join(', ')).toBeLessThanOrEqual(1);
  // and for the cards further along the rail
  const all = await page
    .locator('#rail .pc-stack')
    .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
  expect(Math.max(...all) - Math.min(...all), all.join(', ')).toBeLessThanOrEqual(1);
});

// Idea 3: from 1100px a 3-column grid, no arrows, the first project a 2 x 2 feature tile and the
// other five filling the grid with no holes.
test('wide screens get a grid with a feature tile', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'laptop layout');
  for (const width of [1100, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.locator('#projects .rail-btns')).toBeHidden();
    const boxes = await page.locator('#rail > li').evaluateAll((els) =>
      els.map((e) => {
        const r = e.getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height, id: e.className };
      }),
    );
    expect(boxes).toHaveLength(6);
    const [feat, ...rest] = boxes;
    expect(feat.id).toContain('pc-feature');
    const col = rest[0].w;
    expect(feat.w, 'feature spans two columns').toBeGreaterThan(col * 1.9);
    // two stacked tiles beside it, then a full row of three: flush on every edge
    expect(Math.abs(rest[0].x - rest[1].x)).toBeLessThanOrEqual(1);
    expect(Math.abs(feat.y - rest[0].y)).toBeLessThanOrEqual(1);
    expect(
      Math.abs(feat.y + feat.h - (rest[1].y + rest[1].h)),
      'feature and stack end together',
    ).toBeLessThanOrEqual(1);
    const row = rest.slice(2);
    expect(new Set(row.map((b) => Math.round(b.y))).size, 'last row is level').toBe(1);
    expect(row.map((b) => Math.round(b.x))).toEqual(
      [...row].map((b) => Math.round(b.x)).sort((a, b) => a - b),
    );
    const right = Math.max(...boxes.map((b) => b.x + b.w));
    expect(Math.abs(row[2].x + row[2].w - right)).toBeLessThanOrEqual(1);
    expect(
      await page.locator('#rail').evaluate((r) => r.scrollWidth <= r.clientWidth + 1),
      'no sideways scroll',
    ).toBe(true);
    // one larger srcset step on the feature tile only
    const widths = (sel: string) =>
      page.locator(sel).evaluate((i) => (i.getAttribute('data-srcset') ?? '').match(/\d+w/g));
    expect((await widths('#rail > li:first-child .pc-art img'))!.length).toBe(3);
    expect((await widths('#rail > li:nth-child(2) .pc-art img'))!.length).toBe(2);
  }
  // below 1100px the arrows and the rail stay
  await page.setViewportSize({ width: 1000, height: 900 });
  await expect(page.locator('#projects .rail-btns')).toBeVisible();
});

// WO-029: "Featured" sits only on a card with real cover art.
test('featured only with art', async ({ page }) => {
  await page.goto('/');
  const featured = page
    .locator('#rail > li')
    .filter({ has: page.locator('.pc-feat', { hasText: /^Featured$/ }) });
  // The chip marks the feature tile (the first card by order), nothing else.
  await expect(featured).toHaveCount(1);
  await expect(featured.locator('.pc-link')).toHaveAttribute(
    'href',
    '/projects/gamedev-knowledge-base/',
  );
  for (const card of await featured.all()) {
    await expect(card.locator('.pc-art img')).toHaveCount(1);
    await expect(card.locator('.pa-mark')).toHaveCount(0);
  }
  // The case study's intro follows the same rule: no "Featured" over the title mark.
  await page.goto('/projects/claude-trading-desk/');
  await expect(page.locator('.cs-feat')).toHaveCount(0);
  await page.goto('/projects/greenhorn-quest/');
  await expect(page.locator('.cs-feat')).toHaveCount(0);
  await page.goto('/projects/gamedev-knowledge-base/');
  await expect(page.locator('.cs-feat')).toHaveCount(1);
});

// WO-029: on phones the rule under the Projects lead is inset to the gutter like the cards' rules.
// On a case study, the pager's labels end where their rule ends.
test('rule and pager align', async ({ page, isMobile }) => {
  if (isMobile) {
    await page.goto('/');
    const r = await page.locator('#rail').evaluate((rail) => {
      const box = rail.getBoundingClientRect();
      const cs = getComputedStyle(rail);
      const rule = getComputedStyle(rail, '::before');
      const card = rail.querySelector('li')!.getBoundingClientRect();
      return {
        border: cs.borderTopWidth,
        rule: rule.borderTopWidth,
        left: box.left + parseFloat(cs.paddingLeft),
        right: box.right - parseFloat(cs.paddingRight),
        card: { left: card.left, right: card.right },
        gutter: document.querySelector('#projects-h')!.getBoundingClientRect().left,
      };
    });
    expect(r.border, 'no edge-to-edge border').toBe('0px');
    expect(r.rule).toBe('1px');
    expect(Math.abs(r.left - r.gutter), 'starts at the gutter').toBeLessThanOrEqual(1);
    expect(Math.abs(r.left - r.card.left)).toBeLessThanOrEqual(1);
    expect(Math.abs(r.right - r.card.right)).toBeLessThanOrEqual(1);
    expect(r.right).toBeLessThan(375);

    // WO-033: each card's own rule is straight to both ends, not the bottom edge of a rounded
    // box (which curls up at the corners).
    const cards = await page.locator('#rail > .pc').evaluateAll((els) =>
      els.map((el) => {
        const cs = getComputedStyle(el);
        const rule = getComputedStyle(el, '::before');
        return {
          edge: cs.borderBottomWidth === '0px' || cs.borderBottomLeftRadius === '0px',
          rule: rule.borderBottomWidth,
          radius: [rule.borderBottomLeftRadius, rule.borderBottomRightRadius],
          width: Math.abs(parseFloat(rule.width) - el.getBoundingClientRect().width),
        };
      }),
    );
    expect(cards.length).toBeGreaterThan(0);
    for (const c of cards) {
      expect(c.edge, 'no rounded bottom border').toBe(true);
      expect(c.rule).toBe('1px');
      expect(c.radius).toEqual(['0px', '0px']);
      expect(c.width, 'the rule spans the card').toBeLessThanOrEqual(1);
    }
    return;
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/projects/billable/');
  // WO-033: the "What it does" rules end where Stack's do, at the content column's edge.
  const ends = await page.evaluate(() => {
    const right = (s: string) => document.querySelector(s)!.getBoundingClientRect().right;
    return {
      features: right('.cs-features li'),
      stack: right('.cs-stack tbody td:last-child'),
      main: right('.cs-main'),
    };
  });
  expect(Math.abs(ends.features - ends.stack), 'features end with Stack').toBeLessThanOrEqual(1);
  expect(Math.abs(ends.features - ends.main)).toBeLessThanOrEqual(1);
  // The text inside keeps the reading measure.
  const measure = await page
    .locator('.cs-features li')
    .first()
    .evaluate((li) => {
      const range = document.createRange();
      range.selectNodeContents(li);
      const probe = document.createElement('span');
      probe.style.cssText = 'position: absolute; width: 68ch';
      li.append(probe);
      const m = probe.getBoundingClientRect().width;
      probe.remove();
      return { text: range.getBoundingClientRect().width, m };
    });
  expect(measure.text).toBeLessThanOrEqual(measure.m + 1);
  const pg = page.locator('.cs-pager .cs-pg-next');
  const e = await pg.evaluate((a) => {
    const text = (el: Element) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect();
    };
    const box = a.getBoundingClientRect();
    return {
      rule: { left: box.left, right: box.right },
      k: text(a.querySelector('.cs-pg-k')!).right,
      t: text(a.querySelector('.cs-pg-t')!).right,
    };
  });
  expect(Math.abs(e.k - e.rule.right), '"Next project" ends at its rule').toBeLessThanOrEqual(1);
  expect(Math.abs(e.t - e.rule.right), 'the title ends at its rule').toBeLessThanOrEqual(1);
});

// WO-023: the rail keeps its place. Open the last card, go Back, and the rail is where you left it.
test('projects rail keeps its place', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'the rail scrolls sideways on laptops');
  await page.setViewportSize({ width: 1000, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#projects').evaluate((s) => s.scrollIntoView({ behavior: 'instant' }));
  const rail = page.locator('#rail');
  const fwd = page.getByRole('button', { name: 'Scroll projects forward' });
  await fwd.click();
  const card = page.locator('#rail .pc-link').nth(5);
  await card.scrollIntoViewIfNeeded();
  const left = await rail.evaluate((r) => r.scrollLeft);
  expect(left).toBeGreaterThan(0);
  const href = await card.getAttribute('href');
  await card.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect.poll(() => rail.evaluate((r) => r.scrollLeft)).toBeGreaterThanOrEqual(left - 4);
  expect(Math.abs((await rail.evaluate((r) => r.scrollLeft)) - left)).toBeLessThanOrEqual(4);
  // Only Back/Forward restores it: a reload starts at the first card.
  await page.reload();
  expect(await rail.evaluate((r) => r.scrollLeft)).toBe(0);
});

// The Gamedev Knowledge Base leads the rail with its own screen.
test('the gamedev knowledge base leads the rail', async ({ page }) => {
  await page.goto('/');
  const first = page.locator('#rail > li').first();
  await expect(first.locator('a.pc-link')).toHaveAttribute(
    'href',
    '/projects/gamedev-knowledge-base/',
  );
  await expect(first.locator('.pc-title')).toHaveText('Gamedev Knowledge Base');
  await expect(first.locator('.pc-art img')).toHaveCount(1);
  await expect(first.locator('.pa-mark')).toHaveCount(0);
});

test('the trading desk case study is honest about what it is', async ({ page }) => {
  await page.goto('/projects/claude-trading-desk/');
  await expect(page.getByRole('heading', { level: 1, name: 'Claude Trading Desk' })).toBeVisible();
  // It trades a real account, and says plainly that a person approves every order.
  await expect(page.locator('.cs-problem')).toContainText('real money');
  await expect(page.locator('.cs-problem')).toContainText('approve every order');
  // The live site is behind a sign-in: no link out.
  await expect(page.locator('.cs-cta-a')).toHaveCount(0);
  await expect(page.locator('.cs-planned li').first()).toBeVisible();
  await expect(page.locator('.cs-roadmap')).toContainText('Planned');
});

// Greenhorn Quest is 3D art in the game bezel: framed like Billable, never pixelated.
test('greenhorn quest is framed as a console, without pixel-art rendering', async ({ page }) => {
  await page.goto('/');
  const card = page.locator('#rail > li').nth(2);
  await expect(card.locator('.pc-art')).toHaveClass(/pa-console/);
  await page.goto('/projects/greenhorn-quest/');
  const img = page.locator('.cs-hero .pa-dev img:not(.cc-media)');
  await expect(page.locator('.cs-art')).toHaveClass(/pa-console/);
  expect(await img.evaluate((el) => getComputedStyle(el).imageRendering)).not.toBe('pixelated');
});
