---
title: Agentic Development Knowledge Base
tagline: How to set up AI coding agents so their work is correct, checked and affordable.
category: tool
year: '2026'
platforms: [Web]
live: https://agentic-dev-knowledge-base.pages.dev
problem: Coding agents guess, skip checks and report success that isn't real when you use them as they come. Good advice on fixing that is scattered across repositories, long articles and product docs, and some of it is out of date. I gathered it into one guide with a source on every claim, for my own projects and for anyone who wants agents to take on more of the work.
features:
  - Eight steps in reading order, from why agents fail to the playbooks and templates to copy, plus a reference section.
  - Five everyday tasks shown twice, once with a bare request and once with the setup the guide teaches.
  - Explainers to click through, such as the six phases of a task, what belongs in which memory layer and how much autonomy to give.
  - Checklists for starting a project, auditing a setup, reviewing agent work and vetting a new tool.
  - Search from any page, and source tags that open to show where a claim comes from.
stack:
  - {
      layer: Content,
      tech: 'Plain Markdown folders',
      why: 'Agents and people read the same files, one short page at a time.',
    }
  - {
      layer: Site,
      tech: Astro,
      why: 'Every page is generated from the Markdown at build time, so there is no second copy to keep in step.',
    }
  - { layer: Hosting, tech: 'Cloudflare Pages', why: 'A static site with its own address.' }
engineering:
  - {
      title: 'Every claim has a source',
      body: 'Each rule is tagged to a repository, an article or a documentation check. Where sources disagree, the page says so, and numbers that were measured are kept apart from rules of thumb.',
    }
  - {
      title: 'Checked against the docs',
      body: 'I had 28 product claims checked against official documentation. Seven of them differed from what the articles or common belief said.',
    }
  - {
      title: 'Broken links stop the build',
      body: 'The site will not build if a link or anchor inside it fails to resolve.',
    }
clip:
  src: /clips/agentic-dev-knowledge-base.webp
  alt: 'The Agentic KB home, then the same task done with and without the guide, switching from asking clearly to checking the work and enforcing the rules.'
cover:
  frame: browser
  backdrop: '#334155'
  image: ../../assets/projects/agentic-dev-knowledge-base/01-home.png
  alt: 'The Agentic KB home page: the headline "A practical guide to building software with AI coding agents" beside a numbered reading path.'
gallery:
  title: 'Screens'
  intro: 'Captured from the live site.'
  items:
    - {
        image: ../../assets/projects/agentic-dev-knowledge-base/02-both-ways.png,
        alt: 'Two agent sessions side by side for the same task, release notes: a vague request with a generic answer, and a full brief that gets a useful question back.',
        caption: 'The same task without the guide and with it.',
        shape: wide,
      }
    - {
        image: ../../assets/projects/agentic-dev-knowledge-base/03-lifecycle.png,
        alt: 'The lifecycle page, with six phases from Define to Ship and who decides at the end of each.',
        caption: 'The six phases of a task, and who decides at each gate.',
        shape: wide,
      }
stats:
  - { value: '86', label: 'short pages' }
  - { value: '13', label: 'sources, tagged claim by claim' }
  - { value: '28', label: 'product claims checked against the docs' }
demo: none
accent: '#334155'
order: 3
featured: false
status: ready
---
