---
title: Design Knowledge Base
tagline: What good design looks like when AI agents build interfaces, and how to get there.
category: tool
year: '2026'
platforms: [Web]
live: https://design-knowledge-base.pages.dev
problem: Interfaces built by AI agents tend to look the same. I distilled thirteen open-source design skills, specs and component libraries into one map I can brief an agent from, review work against and use to fix anything that looks generic.
features:
  - 'A companion site that opens on a test bench: switch the signs of AI-made design on and off in a sample screen, and a linter shows which rules fire.'
  - A catalogue of 91 tells and 151 detector rules. The bench checks 87 of the rules live.
  - Principles for what makes a design not look AI-made, for taste and art direction, and for briefing agents.
  - Foundations for typography, colour, layout and spacing, motion, surfaces and depth, copy and voice, and accessibility.
  - Playbooks for a new-UI kickoff and a review checklist, and templates for a design brief and a DESIGN.md file.
stack:
  - {
      layer: Content,
      tech: 'Plain Markdown folders',
      why: 'Principles, foundations, anti-slop, playbooks and templates, so a page can be opened on its own or handed to an agent.',
    }
  - {
      layer: Site,
      tech: Astro,
      why: 'The same content with interactive views, rendered from the Markdown.',
    }
  - { layer: Hosting, tech: 'Cloudflare Pages', why: 'A static site with its own address.' }
engineering:
  - {
      title: 'A map, not an encyclopedia',
      body: 'Open the one page you need: the README routes by intent, such as start a new screen, brief an agent, review before shipping or fix something generic.',
    }
  - {
      title: 'Checked against Google’s DESIGN.md linter',
      body: 'Both DESIGN.md files in the knowledge base pass Google’s official @google/design.md lint tool with no errors or warnings.',
    }
clip:
  src: /clips/design-knowledge-base.webp
  alt: 'The Design KB bench: Fix all drops the sample from 23 rules firing to none, then switching tells back on (a purple to blue gradient, gradient text, crushed tracking) sets rules firing again.'
cover:
  frame: browser
  backdrop: '#1d4e89'
  image: ../../assets/projects/design-knowledge-base/01-home.png
  alt: 'The Design Knowledge Base home page.'
gallery:
  title: 'Screens'
  intro: 'Captured from the live site.'
  items:
    - {
        image: ../../assets/projects/design-knowledge-base/02-tells.png,
        alt: 'The tells catalogue of the Design Knowledge Base.',
        caption: 'The tells that make a design look AI-made.',
        shape: wide,
      }
    - {
        image: ../../assets/projects/design-knowledge-base/03-rules.png,
        alt: 'The detector rules view of the Design Knowledge Base.',
        caption: 'Detector rules.',
        shape: wide,
      }
stats:
  - { value: '13', label: 'open-source design sources distilled into one map' }
  - { value: '91', label: 'tells that make a page look AI-made' }
  - { value: '151', label: 'detector rules, each with a threshold' }
demo: none
accent: '#1d4e89'
order: 2
featured: false
status: ready
---
