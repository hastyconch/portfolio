import { test, expect, type Page } from '@playwright/test';

// WO-027: small alignments and polish. Flush footer rows, a pager rule that spans the content
// column, and a real way out of the 404. WO-033: the section headers vary in layout.

const left = (page: Page, sel: string) =>
  page
    .locator(sel)
    .first()
    .evaluate((el) => el.getBoundingClientRect().left);

// WO-033: three identical headers in a row read as a template. Work keeps its two columns;
// Projects and Music stack the lead under the title. Every title stays the same size.
test('section headers vary', async ({ page, isMobile }) => {
  const head = (title: string, lead: string) =>
    page.evaluate(
      ([t, l]) => {
        const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
        const h = box(t);
        const p = box(l);
        return {
          size: getComputedStyle(document.querySelector(t)!).fontSize,
          title: { left: h.left, right: h.right, bottom: h.bottom },
          lead: { left: p.left, top: p.top },
        };
      },
      [title, lead] as const,
    );
  await page.goto('/work');
  const work = await head('#work-h', '#work .sh-lead');
  await page.goto('/');
  const projects = await head('#projects-h', '#projects .sh-lead');
  const music = await head('#music-h', '#music .mu-story-lead');

  for (const [name, h] of [
    ['Projects', projects],
    ['Music', music],
  ] as const) {
    expect(h.lead.top, `${name}: the lead sits under the title`).toBeGreaterThanOrEqual(
      h.title.bottom - 1,
    );
    expect(Math.abs(h.lead.left - h.title.left), `${name}: one column`).toBeLessThanOrEqual(1);
    expect(h.size, `${name}: the same title size as Work`).toBe(work.size);
  }
  if (isMobile) return;

  // Laptops: Work's lead sits beside its title, on the same line.
  expect(work.lead.left, 'Work: the lead beside the title').toBeGreaterThan(work.title.right);
  expect(work.lead.top).toBeLessThan(work.title.bottom);
  // The rail arrows sit at the right of the Projects header, level with it (below 1100px; from
  // 1100px the projects are a grid and there are no arrows).
  const wide = (page.viewportSize()?.width ?? 0) >= 1100;
  if (wide) {
    await expect(page.locator('#projects .rail-btns')).toBeHidden();
    return;
  }
  const btns = (await page.locator('#projects .rail-btns').boundingBox())!;
  const header = (await page.locator('#projects .sh').boundingBox())!;
  expect(btns.x + btns.width).toBeGreaterThan(header.x + header.width - 2);
  expect(btns.y).toBeGreaterThanOrEqual(header.y);
  expect(btns.y + btns.height).toBeLessThanOrEqual(header.y + header.height + 1);
});

test('alignments', async ({ page, isMobile }) => {
  await page.goto('/');
  const rule = await left(page, '.ft-links');
  const labels = await page
    .locator('.ft-label')
    .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().left));
  expect(labels.length).toBeGreaterThan(0);
  for (const x of labels)
    expect(Math.abs(x - rule), 'label is flush with its hairline').toBeLessThanOrEqual(1);
  // One column on phones: the labels start where "Get in touch" does. (On laptops the links
  // are the second column, flush with their own rules.)
  if (isMobile) {
    const title = await left(page, '#contact-h');
    for (const x of labels)
      expect(Math.abs(x - title), 'label is flush with the title').toBeLessThanOrEqual(1);
  }

  // The first project (Gamedev Knowledge Base) has only a "Next project" link: its rule
  // spans the content column, from the column's start to its end.
  await page.goto('/projects/gamedev-knowledge-base/');
  const main = (await page.locator('.cs-main').boundingBox())!;
  const pager = page.locator('.cs-pager .cs-pg');
  await expect(pager).toHaveCount(1);
  await expect(pager).toContainText('Next project');
  const pg = (await pager.boundingBox())!;
  expect(Math.abs(pg.x - main.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(pg.x + pg.width - (main.x + main.width))).toBeLessThanOrEqual(1);
  expect(await pager.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('1px');
});

// Phase 16: the case-study gallery is spread through the page, one full-width screen after each
// section. The first carries the gallery's heading and the TOC anchor; every screen has a caption.
test('case-study screens sit between sections, the first under the gallery heading', async ({
  page,
}) => {
  for (const slug of ['greenhorn-quest', 'felt-and-tiles', 'billable']) {
    await page.goto(`/projects/${slug}/`);
    await expect(page.locator('#gallery-h')).toHaveCount(1);
    await expect(page.locator('#gallery')).toHaveCount(1);
    await expect(page.locator('.cs-toc a[href="#gallery"]')).toHaveCount(1);
    const shots = page.locator('.cs-shot');
    expect(await shots.count()).toBeGreaterThanOrEqual(2);
    // Not one block: each screen is followed by a section, not by the next screen.
    const adjacent = await page.locator('.cs-shot-block + .cs-shot-block').count();
    expect(adjacent, `${slug}: screens in one run`).toBe(0);
    const w = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(w, `${slug}: sideways scroll`).toBeLessThanOrEqual(0);
  }
});

test('404 way out', async ({ page }) => {
  await page.goto('/this-page-does-not-exist/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  const home = page.getByRole('main').getByRole('link', { name: 'Go to the home page' });
  await expect(home).toHaveAttribute('href', '/');
  const box = (await home.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  const projects = page.getByRole('main').getByRole('link', { name: 'Projects', exact: true });
  await expect(projects).toHaveAttribute('href', '/#projects');
  expect((await projects.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await projects.click();
  await expect(page).toHaveURL(/\/#projects$/);
});

// WO-038: the résumé redesign. It lands like the other sections, uses colour with contrast, and
// its two columns end together.

/** Walks the page once, so the demo islands have hydrated and no longer move the target. */
const hydrate = async (page: Page) => {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 600) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
    await page.waitForTimeout(40);
  }
  await page.waitForLoadState('networkidle');
};
test('résumé lands like the other sections', async ({ page, isMobile }) => {
  // A cold load at the fragment, so the jump is the browser's own; read once it has settled.
  const landed = async (id: string) => {
    await page.goto('about:blank');
    await page.goto(`/work#${id}`);
    await hydrate(page);
    await page.evaluate(
      (id) => document.getElementById(id)!.scrollIntoView({ behavior: 'instant' }),
      id,
    );
    await page.waitForTimeout(400);
    return page.evaluate(
      (id) => Math.round(document.getElementById(`${id}-h`)!.getBoundingClientRect().top),
      id,
    );
  };
  const resume = await landed('resume');
  if (isMobile) {
    const work = await landed('work');
    expect(Math.abs(resume - work), `résumé ${resume}, work ${work}`).toBeLessThanOrEqual(2);
  } else {
    expect(Math.abs(resume - 108), `résumé title top ${resume}`).toBeLessThanOrEqual(2);
  }
});

test('résumé has colour with contrast', async ({ page }) => {
  await page.goto('/work');
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    // Let the colour transitions (150ms) finish, so the resting state is measured.
    await page.waitForTimeout(400);
    const found = await page.locator('#resume').evaluate((section) => {
      // Any CSS colour (color-mix included) to sRGB, through a canvas.
      const ctx = document.createElement('canvas').getContext('2d', {
        willReadFrequently: true,
      })!;
      const rgba = (c: string) => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = '#000';
        ctx.fillStyle = c;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        return { r, g, b, a: a / 255 };
      };
      const lum = (c: string) => {
        const f = (v: number) => {
          const s = v / 255;
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        };
        const { r, g, b } = rgba(c);
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const ratio = (a: string, b: string) => {
        const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
        return (x + 0.05) / (y + 0.05);
      };
      const bgOf = (start: Element) => {
        for (let el: Element | null = start; el; el = el.parentElement) {
          const bg = getComputedStyle(el).backgroundColor;
          if (rgba(bg).a > 0.5) return bg;
        }
        return getComputedStyle(document.body).backgroundColor;
      };
      const key = (c: string) => {
        const { r, g, b } = rgba(c);
        return `${r},${g},${b}`;
      };
      const body = getComputedStyle(document.body);
      const plain = new Set([key(body.color), key(body.backgroundColor)]);
      const accent = key(body.getPropertyValue('--ln-accent'));
      const texts: { text: string; ratio: number }[] = [];
      const roles = new Set<string>();
      for (const el of section.querySelectorAll('*')) {
        if (!el.getClientRects().length) continue;
        const cs = getComputedStyle(el);
        const bg = bgOf(el);
        // Every visible run of text, its colour on its own background.
        const own = [...el.childNodes].some(
          (n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim(),
        );
        if (own) {
          texts.push({ text: el.textContent!.trim().slice(0, 40), ratio: ratio(cs.color, bg) });
          if (!plain.has(key(bg))) roles.add('tinted surface');
          if (key(cs.color) === accent) roles.add('accent text');
        }
        // The timeline's marks (borders on pseudo-elements, so they print too).
        for (const pseudo of ['::before', '::after']) {
          const p = getComputedStyle(el, pseudo);
          if (p.content !== 'none' && parseFloat(p.borderLeftWidth) > 0)
            if (key(p.borderLeftColor) === accent) roles.add('accent marks');
        }
      }
      return { texts, roles: [...roles] };
    });
    expect(found.roles, `${scheme}: a tinted panel`).toContain('tinted surface');
    expect(found.roles, `${scheme}: accent text`).toContain('accent text');
    expect(found.roles, `${scheme}: accent marks`).toContain('accent marks');
    expect(found.texts.length).toBeGreaterThan(20);
    for (const t of found.texts)
      expect(t.ratio, `${scheme}: "${t.text}"`).toBeGreaterThanOrEqual(4.5);
  }
});

test('résumé columns balance', async ({ page, isMobile }) => {
  test.skip(isMobile, 'two columns from 1000px');
  await page.goto('/work');
  const [main, side] = await page.evaluate(() =>
    ['.cv-main', '.cv-side'].map((s) => {
      const col = document.querySelector(`#resume ${s}`)!;
      return {
        top: col.getBoundingClientRect().top,
        end: col.lastElementChild!.getBoundingClientRect().bottom,
      };
    }),
  );
  expect(Math.abs(main.top - side.top), 'side by side').toBeLessThanOrEqual(1);
  expect(
    Math.abs(main.end - side.end),
    `experience ends at ${main.end}, the side column at ${side.end}`,
  ).toBeLessThanOrEqual(240);
});

// WO-043: the résumé on phones. A third shorter: each role shows its first three bullets and
// the rest sit behind "Show N more"; the bullets get the width; print shows every bullet.

/** Each bullet's text width (its box less its padding) and whether it shows. */
const bullets = (page: Page) =>
  page.locator('#resume .cv-bullets li').evaluateAll((els) =>
    els.map((el) => {
      const cs = getComputedStyle(el);
      return {
        shown: el.checkVisibility(),
        width: el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
      };
    }),
  );

test('résumé is short on phones', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only');
  await page.goto('/work');
  const height = await page
    .locator('#resume')
    .evaluate((el) => Math.round(el.getBoundingClientRect().height));
  expect(height, `résumé height at 375 × 812`).toBeLessThanOrEqual(2100);
  // Collapsed, every role shows at most its first three bullets.
  const shown = await page
    .locator('#resume .cv-item')
    .evaluateAll((items) =>
      items.map(
        (it) =>
          [...it.querySelectorAll('.cv-bullets li')].filter((li) => li.checkVisibility()).length,
      ),
    );
  for (const n of shown) expect(n).toBeLessThanOrEqual(3);
});

test('résumé bullets are readable on phones', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only');
  for (const [width, min] of [
    [375, 260],
    [320, 220],
  ] as const) {
    await page.setViewportSize({ width, height: 812 });
    await page.goto('/work');
    // Open every fold, so every bullet is measured.
    for (const more of await page.locator('#resume .cv-more > summary').all()) await more.click();
    const all = await bullets(page);
    expect(all.length).toBeGreaterThan(3);
    for (const [i, b] of all.entries()) {
      expect(b.shown, `${width}: bullet ${i} shows once opened`).toBe(true);
      expect(b.width, `${width}: bullet ${i} is ${b.width}px wide`).toBeGreaterThanOrEqual(min);
    }
  }
});

test('résumé more bullets', async ({ page, isMobile }) => {
  await page.goto('/work');
  const total = (await bullets(page)).length;
  const fold = page.locator('#resume .cv-more').first();
  const hidden = await fold.locator('li').count();
  expect(hidden, 'a role with more than three bullets').toBeGreaterThan(0);
  if (isMobile) {
    // A native disclosure (<details>): what the browser announces for the toggle, read from
    // Chromium's accessibility tree (Playwright's role engine does not map <summary>).
    const cdp = await page.context().newCDPSession(page);
    const announced = async () => {
      const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
      const { nodeId } = await cdp.send('DOM.querySelector', {
        nodeId: root.nodeId,
        selector: '#resume .cv-more > summary',
      });
      const { nodes } = await cdp.send('Accessibility.getPartialAXTree', {
        nodeId,
        fetchRelatives: false,
      });
      const [n] = nodes;
      const expanded = n.properties?.find((p) => p.name === 'expanded')?.value.value;
      return { name: n.name?.value, expanded };
    };
    const toggle = fold.locator('summary');
    await expect(toggle).toBeVisible();
    expect((await toggle.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expect(fold.locator('li').first()).toBeHidden();
    expect(await announced()).toEqual({ name: `Show ${hidden} more`, expanded: false });
    await toggle.click();
    for (const li of await fold.locator('li').all()) await expect(li).toBeVisible();
    expect(await announced()).toEqual({ name: 'Show fewer', expanded: true });
    await toggle.press('Enter');
    await expect(fold.locator('li').first()).toBeHidden();
    expect(await announced()).toEqual({ name: `Show ${hidden} more`, expanded: false });
  } else {
    // Wider screens show every bullet, with no toggle.
    await expect(fold.locator('summary')).toBeHidden();
    expect((await bullets(page)).filter((b) => b.shown).length).toBe(total);
  }
  // Print (and the PDF) shows every bullet, with no toggle, even with the fold closed.
  await page.emulateMedia({ media: 'print' });
  await expect(fold.locator('summary')).toBeHidden();
  expect((await bullets(page)).filter((b) => b.shown).length).toBe(total);
});

// Phase 16: link previews, a findable résumé, and a hero strip that is a cross-section.
test('every page has Open Graph and Twitter tags with the share image', async ({
  page,
  request,
}) => {
  for (const path of ['/', '/work', '/projects/billable/', '/music/im-artificial/']) {
    await page.goto(path);
    const meta = (p: string) =>
      page.locator(`meta[property="${p}"], meta[name="${p}"]`).getAttribute('content');
    expect(await meta('og:title'), path).toBeTruthy();
    expect(await meta('og:description'), path).toBeTruthy();
    expect(await meta('og:type'), path).toBe('website');
    expect(await meta('og:url'), path).toMatch(/^https:\/\/nakuliyer\.pages\.dev\//);
    expect(await meta('og:image'), path).toBe('https://nakuliyer.pages.dev/og.png');
    expect(await meta('twitter:card'), path).toBe('summary_large_image');
  }
  const img = await request.get('/og.png');
  expect(img.status()).toBe(200);
  expect((await img.body()).length, 'share image under 150 KB').toBeLessThan(150 * 1024);
});

test('the résumé is in the nav and the hero; the hero strip is a mix and hides on phones', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Sections' });
  if (isMobile) await nav.getByText('Menu').click();
  await expect(nav.getByRole('link', { name: 'Résumé', exact: true }).first()).toHaveAttribute(
    'href',
    '/work#resume',
  );
  await expect(page.locator('.hero').getByRole('link', { name: /^Client work/ })).toHaveAttribute(
    'href',
    '/work',
  );
  const strip = page.locator('.hero .proof');
  if (isMobile) {
    await expect(strip).toBeHidden();
  } else {
    const hrefs = await strip
      .locator('a')
      .evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    expect(hrefs).toEqual(['/projects/gamedev-knowledge-base/', '/music/im-artificial/', '/work']);
  }
});
