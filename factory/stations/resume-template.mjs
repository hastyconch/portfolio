// The résumé document (one Letter page), used only for public/resume.pdf. It has its own layout
// instead of the /work page's print view, and takes every word from the site's content files:
// resume.json, profile.json and the project entries (title, tagline, accent, live link).
//
// The source order is the reading order (name, contact, profile, experience, capabilities,
// projects), so text extraction and screen readers get it in sequence.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SITE = 'https://nakuliyer.pages.dev';

const esc = (/** @type {string} */ s) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const bare = (/** @type {string} */ href) =>
  href.replace(/^(https?:\/\/(www\.)?|mailto:)/, '').replace(/\/$/, '');

/** One-line front matter fields of the project entries, in site order. @param {string} root */
function projects(root) {
  const dir = join(root, 'src/content/projects');
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const src = readFileSync(join(dir, f), 'utf8');
      const field = (/** @type {string} */ k) =>
        new RegExp(`^${k}: *(.+)$`, 'm')
          .exec(src)?.[1]
          .trim()
          .replace(/^(['"])(.*)\1$/, '$2');
      const p = {
        title: field('title'),
        tagline: field('tagline'),
        accent: field('accent'),
        order: Number(field('order')),
        href: field('live') ?? `${SITE}/projects/${f.replace(/\.md$/, '')}/`,
      };
      if (!p.title || !p.tagline || !p.accent || !p.order)
        throw new Error(`resume pdf: ${f} needs a one-line title, tagline, accent and order`);
      return /** @type {Record<'title' | 'tagline' | 'accent' | 'href', string> & { order: number }} */ (
        p
      );
    })
    .sort((a, b) => a.order - b.order);
}

/** @param {string} root repository root @param {string} title document title */
export function resumeHtml(root, title) {
  const json = (/** @type {string} */ f) =>
    JSON.parse(readFileSync(join(root, 'src/content', f), 'utf8'))[0];
  const cv = json('resume.json');
  const me = json('profile.json');
  const links = me.links.filter((/** @type {any} */ l) => /^(https?|mailto):/.test(l.href));
  const contact = [...links, { label: 'Portfolio', href: SITE }];

  const role = (/** @type {any} */ e) => `
    <li class="role">
      <div class="role-top">
        <h3>${esc(e.org)}</h3>
        ${e.start && e.end ? `<p class="when">${esc(e.start === e.end ? e.start : `${e.start} – ${e.end}`)}</p>` : ''}
      </div>
      <p class="role-title">${esc(e.title)}</p>
      <ul class="bullets">${e.bullets.map((/** @type {string} */ b) => `<li>${esc(b)}</li>`).join('')}</ul>
    </li>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<style>
  @page { size: Letter; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --ink: #1a1714; --ink-2: #4a443e; --rule: #ddd5cb; --tint: #f7f2ec;
    --dark: #14110f; --accent: #a63d17; --accent-on-dark: #ff9b66;
    --side: 1.8in; --gap: 0.32in; --pad: 0.5in;
  }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body {
    width: 8.5in; height: 11in; overflow: hidden;
    display: grid; grid-template-rows: auto 1fr auto;
    font: 400 9.2pt/1.36 'DM Sans', sans-serif; color: var(--ink); background: #fff;
  }
  h1, h2, h3 { font-family: 'Bricolage Grotesque', sans-serif; }
  ul, ol { list-style: none; }
  a { color: inherit; text-decoration: none; }

  /* Name band, edge to edge */
  header { background: var(--dark); color: #fff; padding: 0.36in var(--pad) 0.2in; }
  h1 { font-size: 36pt; font-weight: 800; line-height: 1; letter-spacing: -0.025em; }
  .headline {
    font: 600 13pt/1.25 'Bricolage Grotesque', sans-serif;
    color: var(--accent-on-dark);
  }
  .who { display: grid; grid-template-columns: auto auto; justify-content: space-between; align-items: end; }
  .who div { text-align: right; }
  .where { margin-top: 2pt; font-size: 9.2pt; color: #d9d2ca; }
  .contact {
    display: grid; grid-template-columns: repeat(${contact.length}, auto);
    justify-content: space-between; margin-top: 0.15in; padding-top: 0.1in;
    border-top: 0.75pt solid #4a423b;
  }
  .contact dt { font-size: 7.6pt; font-weight: 600; color: #b5aca2; }
  .contact dd { font-size: 9pt; font-weight: 500; }

  /* Two columns on one baseline: both start with a section title at the same height */
  main {
    display: grid; grid-template-columns: minmax(0, 1fr) var(--side); column-gap: var(--gap);
    padding: 0.23in var(--pad) 0.12in;
  }
  h2 {
    font-size: 12.5pt; font-weight: 800; line-height: 1.2; color: var(--accent);
    padding-bottom: 3pt; margin-bottom: 5pt; border-bottom: 1.5pt solid var(--accent);
  }
  .summary { font-size: 9.8pt; line-height: 1.38; margin-bottom: 0.19in; }
  .role + .role { margin-top: 11pt; }
  .role-top { display: flex; justify-content: space-between; align-items: baseline; }
  h3 { font-size: 11.5pt; font-weight: 700; line-height: 1.25; }
  .when { font-weight: 600; font-variant-numeric: tabular-nums; color: var(--ink-2); }
  .role-title { font-weight: 600; color: var(--ink-2); }
  .bullets { margin-top: 3.5pt; }
  /* No positioned boxes: they paint last, which would put the bullets after everything else in
     the PDF's text order (what applicant tracking software reads). */
  .bullets li { display: grid; grid-template-columns: 11pt minmax(0, 1fr); }
  .bullets li + li { margin-top: 2.8pt; }
  .bullets li::before {
    content: ''; margin: 4.4pt 0 0 1pt; width: 3.6pt; height: 3.6pt;
    border-radius: 50%; background: var(--accent);
  }
  .group + .group { margin-top: 15pt; }
  .group h3 { font-size: 10.4pt; margin-bottom: 2pt; }
  .group li { line-height: 1.46; color: var(--ink-2); }

  /* Projects: a tinted band closes the page, each project under its own colour */
  .projects { background: var(--tint); padding: 0.13in var(--pad) 0.17in; }
  .projects h2 { border: 0; padding: 0; }
  .grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5pt 0.2in; }
  .grid li {
    border-top: 3pt solid var(--ac); padding-top: 3.5pt;
    /* title and tagline take shared rows, so every tagline in a row starts level */
    display: grid; grid-row: span 2; grid-template-rows: subgrid; row-gap: 0;
  }
  .grid h3 { text-wrap: balance; font-size: 10.2pt; line-height: 1.2; color: var(--ac); }
  .grid p { margin-top: 1pt; font-size: 8.8pt; line-height: 1.28; color: var(--ink-2); }
</style>
</head>
<body>
<header>
  <div class="who">
    <h1>${esc(me.name)}</h1>
    <div>
      <p class="headline">${esc(me.headline)}</p>
      <p class="where">${esc(me.roleLine)} · ${esc(me.location)}</p>
    </div>
  </div>
  <dl class="contact">${contact
    .map(
      (l) =>
        `<div><dt>${esc(l.label)}</dt><dd><a href="${esc(l.href)}">${esc(bare(l.href))}</a></dd></div>`,
    )
    .join('')}</dl>
</header>
<main>
  <div>
    <section><h2>Profile</h2><p class="summary">${esc(cv.summary)}</p></section>
    <section><h2>Experience</h2><ol>${cv.experience.map(role).join('')}</ol></section>
  </div>
  <div>
    <section><h2>Capabilities</h2>${cv.capabilities
      .map(
        (/** @type {any} */ c) =>
          `<div class="group"><h3>${esc(c.group)}</h3><ul>${c.items.map((/** @type {string} */ i) => `<li>${esc(i)}</li>`).join('')}</ul></div>`,
      )
      .join('')}</section>
    ${
      cv.education.length
        ? `<section style="margin-top:0.19in"><h2>Education</h2>${cv.education
            .map(
              (/** @type {any} */ e) =>
                `<div class="group"><h3>${esc(e.school)}</h3><p>${esc(e.detail)}</p></div>`,
            )
            .join('')}</section>`
        : ''
    }
  </div>
</main>
<section class="projects">
  <h2>Projects I've built with AI</h2>
  <ul class="grid">${projects(root)
    .map(
      (p) =>
        `<li style="--ac:${esc(p.accent)}"><h3><a href="${esc(p.href)}">${esc(p.title)}</a></h3><p>${esc(p.tagline)}</p></li>`,
    )
    .join('')}</ul>
</section>
</body>
</html>`;
}
