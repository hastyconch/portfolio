#!/usr/bin/env node
// Résumé PDF. Renders resume-template.mjs (a one-page layout of its own, filled from the site's
// content files) to public/resume.pdf with Playwright. The PDF is committed because the Pages
// build has no browser, so a hash of what it is made from sits beside it.
//
//   node factory/stations/resume-pdf.mjs          regenerate
//   node factory/stations/resume-pdf.mjs --check  fail if the PDF is missing or the hash is stale
//
// The hash is sha256 over the rendered HTML and this script, so a change to any word, colour or
// rule that reaches the page marks the PDF stale, and other edits do not.

import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { resumeHtml } from './resume-template.mjs';

const ROOT = new URL('../..', import.meta.url).pathname;
const DIST = join(ROOT, 'dist');
const PDF = join(ROOT, 'public/resume.pdf');
const HASH = join(ROOT, 'factory/stations/resume-pdf.hash');
const [{ name }] = JSON.parse(readFileSync(join(ROOT, 'src/content/profile.json'), 'utf8'));
const TITLE = `${name}, Résumé`;

const html = resumeHtml(ROOT, TITLE);

const hash = () =>
  createHash('sha256')
    .update(html)
    .update(readFileSync(join(ROOT, 'factory/stations/resume-pdf.mjs')))
    .digest('hex');

if (process.argv.includes('--check')) {
  const want = hash();
  const have = existsSync(HASH) ? readFileSync(HASH, 'utf8').trim() : '';
  if (!existsSync(PDF) || statSync(PDF).size === 0) {
    console.error('✗ resume pdf: public/resume.pdf is missing. Run `npm run resume:pdf`.');
    process.exit(1);
  }
  if (have !== want) {
    console.error(
      '✗ resume pdf: stale. The content, the template or this script changed since the PDF was made. Run `npm run resume:pdf`.',
    );
    process.exit(1);
  }
  console.log('✓ resume pdf: up to date');
  process.exit(0);
}

// The site's own faces, inlined so nothing loads from the network.
const face = (
  /** @type {string} */ family,
  /** @type {string} */ file,
  /** @type {string} */ weight,
) => {
  const data = readFileSync(join(ROOT, 'node_modules/@fontsource-variable', file)).toString(
    'base64',
  );
  return `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff2;base64,${data}) format('woff2')}`;
};
const fonts =
  face(
    'Bricolage Grotesque',
    'bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2',
    '200 800',
  ) + face('DM Sans', 'dm-sans/files/dm-sans-latin-wght-normal.woff2', '100 1000');

const { chromium } = await import('@playwright/test');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 816, height: 1056 },
    deviceScaleFactor: 2,
  });
  await page.emulateMedia({ media: 'print', colorScheme: 'light' });
  await page.setContent(html.replace('<style>', `<style>${fonts}`));
  // Runs in the page. The page is a fixed sheet, so content that outgrows it must fail here
  // instead of being cut off.
  /* global document */
  const over = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.body.scrollHeight - document.body.clientHeight;
  });
  if (process.argv.includes('--png'))
    await page.screenshot({ path: join(ROOT, 'factory/out/resume.png'), fullPage: true });
  if (over > 0) throw new Error(`resume pdf: the content is ${over}px too tall for one page`);
  // Positioned boxes paint last, so their text would land after everything else in the PDF's
  // text order, which is what applicant tracking software reads.
  /* global getComputedStyle */
  const lifted = await page.evaluate(
    () =>
      [...document.body.querySelectorAll('*')].filter(
        (e) => getComputedStyle(e).position !== 'static',
      ).length,
  );
  if (lifted > 0) throw new Error(`resume pdf: ${lifted} positioned elements break the text order`);
  // Tagged (structure from the HTML, SC 1.3.1) with an outline from the headings.
  await page.pdf({
    path: PDF,
    preferCSSPageSize: true,
    printBackground: true,
    tagged: true,
    outline: true,
  });
} finally {
  await browser.close();
}
writeFileSync(HASH, hash() + '\n');
// Keep the current build in step, so a preview serves the new file without rebuilding.
if (existsSync(DIST)) copyFileSync(PDF, join(DIST, 'resume.pdf'));
console.log(`✓ resume pdf: wrote public/resume.pdf (${statSync(PDF).size} bytes) and its hash`);
