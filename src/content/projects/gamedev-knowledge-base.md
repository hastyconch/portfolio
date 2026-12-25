---
title: Gamedev Knowledge Base
tagline: A map of how people use AI agents, Blender and live engine links to make good-looking games.
category: tool
year: '2026'
platforms: [Web]
live: https://gamedev-knowledge-base.pages.dev
problem: Games made with AI agents tend to look generic unless the process is tight. I gathered how people are actually doing it into one place I can open the single page I need from, and it feeds the way I start every new game.
features:
  - A companion site in five sections, with interactive figures such as a build loop you can step through, an asset route picker and a hit-stop demo.
  - An asset pipeline in nine pages, from choosing a route to exporting for Unity, Unreal, Godot, Roblox and the web.
  - Principles for what makes games look and feel excellent, for briefing agents and for verifying by numbers.
  - Engine notes for Unreal and Unity with a live agent connection.
  - A new-game kickoff checklist, and a troubleshooter that lists 89 failures with the cause and fix for each.
stack:
  - {
      layer: Content,
      tech: 'Plain Markdown folders',
      why: 'Principles, assets, engines, look and feel, playbooks, templates and sources, each easy to open on its own.',
    }
  - {
      layer: Site,
      tech: Astro,
      why: 'The site reads the Markdown directly, so the knowledge base stays the source of truth.',
    }
  - { layer: Hosting, tech: 'Cloudflare Pages', why: 'A static site with its own address.' }
engineering:
  - {
      title: 'A map, not an encyclopedia',
      body: 'Each page answers one question, and the home page leads with one loop: contract, numbers, build one part, measure, render, fix, human gate, commit.',
    }
  - {
      title: 'Links checked',
      body: 'A link checker confirms that all 3,997 internal links and anchors across the site resolve.',
    }
clip:
  src: /clips/gamedev-knowledge-base.webp
  alt: 'The Game Dev KB home steps through the build loop, then the route picker asks what you are making and follows up on a character.'
cover:
  frame: browser
  backdrop: '#9a3412'
  image: ../../assets/projects/gamedev-knowledge-base/01-home.png
  alt: 'The Game Dev KB home page: the headline One loop builds everything above a diagram of the eight-step loop, with the section pages down the side.'
gallery:
  title: 'Screens'
  intro: 'Captured from the live site.'
  items:
    - {
        image: ../../assets/projects/gamedev-knowledge-base/02-pipeline.png,
        alt: 'The asset pipeline in the Game Dev KB: nine stages from reference to engine.',
        caption: 'The asset pipeline, in nine stages.',
        shape: wide,
      }
    - {
        image: ../../assets/projects/gamedev-knowledge-base/03-troubleshooter.png,
        alt: 'The troubleshooter in the Game Dev KB, with a chart of failures by area.',
        caption: 'The troubleshooter: fix something that looks wrong.',
        shape: wide,
      }
stats:
  - { value: '3,997', label: 'internal links and anchors, all checked to resolve' }
  - { value: '89', label: 'failures listed with a cause and a fix' }
  - { value: '9', label: 'stages from reference to engine' }
demo: none
accent: '#9a3412'
order: 1
featured: false
status: ready
---
