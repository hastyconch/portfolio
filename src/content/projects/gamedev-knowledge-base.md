---
title: Gamedev Knowledge Base
tagline: A map of how people use AI agents, Blender and live engine links to make good-looking games.
category: tool
year: '2026'
platforms: [Web]
live: https://gamedev-knowledge-base.pages.dev
problem: Games made with AI agents tend to look generic unless the process is tight. I gathered how people are actually doing it into one place I can open the single page I need from, and it feeds the way I start every new game.
features:
  - A companion site with interactive views, charts and checklists, such as an asset pipeline view, a route picker and a rendering explorer.
  - An asset pipeline in nine pages, from choosing a route to exporting for Unity, Unreal, Godot, Roblox and the web.
  - Principles for what makes games look and feel excellent, for briefing agents and for verifying by numbers.
  - Engine notes for Unreal and Unity with a live agent connection.
  - Playbooks, including a new-game kickoff and a failure-modes troubleshooter.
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
      body: 'Each page answers one question, and the home page leads with one loop: contract, numbers, build one thing, measure, look, capped fix, human gate.',
    }
  - {
      title: 'Links checked',
      body: 'A link checker confirms that all 4,068 internal links and anchors across the site resolve.',
    }
clip:
  src: /clips/gamedev-knowledge-base.webp
  alt: 'The Game Dev KB home, then the route picker: a character made of rigid parts gets the Code in Blender route, then a building gets its route.'
cover:
  frame: browser
  backdrop: '#9a3412'
  image: ../../assets/projects/gamedev-knowledge-base/01-home.png
  alt: 'The Game Dev KB home page: a headline on what makes games look and feel excellent, a diagram of one loop and a list of views down the side.'
gallery:
  title: 'Screens'
  intro: 'Captured from the live site.'
  items:
    - {
        image: ../../assets/projects/gamedev-knowledge-base/02-pipeline.png,
        alt: 'The asset pipeline view of the Game Dev KB.',
        caption: 'The asset pipeline view.',
        shape: wide,
      }
    - {
        image: ../../assets/projects/gamedev-knowledge-base/03-troubleshooter.png,
        alt: 'The troubleshooter view of the Game Dev KB.',
        caption: 'The troubleshooter: fix something that looks wrong.',
        shape: wide,
      }
stats:
  - { value: '4,068', label: 'internal links and anchors, all checked to resolve' }
demo: none
accent: '#9a3412'
order: 1
featured: false
status: ready
---
