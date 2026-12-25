---
title: Greenhorn Quest
tagline: A satirical 3D fantasy adventure that runs in the browser, built by a fleet of AI agents.
category: game
year: '2026'
platforms: [Desktop web]
live: https://greenhorn-quest.pages.dev
problem: I wanted a proof of concept for what a web game can look and feel like when it is built on a MacBook Air by a fleet of AI agents. Pip, a first-day hero, must rescue his friend Bram the bard from Lord Maldrek, a dark lord who knows he is the final boss. Everyone in the world knows how these stories go and is a little tired of it.
features:
  - A third-person adventure in a painted, storybook style through a meadow, a forest and a castle, in about 10 to 15 minutes.
  - Sword combo, dodge roll, lock-on, a Gatekeeper golem boss and a final boss who is well aware of his role.
  - Choose one of four elements (fire, water, earth or wind) at the sage's shrines; each has two spells and a status effect.
  - Keyboard and mouse or gamepad. It needs a desktop browser with WebGPU and falls back to WebGL2.
planned:
  - A much bigger game after the castle, with a camp, four new regions and a boss in each. It is built and being tested, and is not in the public version yet.
stack:
  - {
      layer: Rendering,
      tech: 'three.js (WebGPU, WebGL2 fallback)',
      why: 'A 3D scene in the browser with no plugin to install.',
    }
  - { layer: Physics, tech: Rapier, why: 'Collision and movement for a third-person character.' }
  - {
      layer: Simulation,
      tech: 'TypeScript (strict), a pure 60 Hz sim',
      why: 'The whole game runs in Node, so bots can play it start to finish in seconds.',
    }
  - {
      layer: Assets,
      tech: 'Headless Blender Python',
      why: 'The models are built by script, then painted reference art is projected onto them as texture.',
    }
  - {
      layer: Tooling,
      tech: 'Vite · Vitest · Playwright',
      why: 'Fast builds, and tests that check the game as well as the code.',
    }
engineering:
  - {
      title: 'A fleet with a director',
      body: 'One model planned the game, froze typed contracts between lanes and wrote a brief per task. Lighter models built each task in its own git worktree, and harder tasks got a fresh adversarial review. I played at five milestone gates. The repository now holds 222 merged pull requests, including the work on the bigger game.',
    }
  - {
      title: 'Measured, not eyeballed',
      body: 'On a fanless MacBook Air M4 the repainted game dropped 0 frames in 600 at each of its four busiest spots. A full play-through downloads about 21 MB.',
    }
  - {
      title: 'Tuning in data',
      body: 'All balance numbers live in schema-validated JSON, so a bot playthrough checks that every element can win the game.',
    }
  - {
      title: 'Known rough edges',
      body: 'The camera can jump if you turn the view while Lord Maldrek falls, and it ends up inside the stone arch if you stand in the castle gate and look back out.',
    }
clip:
  src: /clips/greenhorn-quest.webp
  alt: 'Pip walks past the element shrines, fights slimes in the meadow, then faces the Gatekeeper golem as it slams the ground.'
cover:
  frame: console
  backdrop: '#2d6a4f'
  image: ../../assets/projects/greenhorn-quest/03-gatekeeper.jpg
  alt: 'Pip, a small hero in a dented helmet and an orange cape, faces a huge stone golem with raised fists in front of the castle gate.'
gallery:
  title: 'Screens'
  intro: 'Captured from the live game.'
  items:
    - {
        image: ../../assets/projects/greenhorn-quest/02-meadow.jpg,
        alt: 'The tutorial meadow: Pip swings his sword at green slimes on a stone path.',
        caption: 'The tutorial meadow.',
        shape: wide,
      }
    - {
        image: ../../assets/projects/greenhorn-quest/01-grove.jpg,
        alt: "Sage's Grove: Pip beside Elder Thistlewick on a stone path, with the earth and water shrines ahead.",
        caption: "Sage's Grove, where you choose your element.",
        shape: wide,
      }
    - {
        image: ../../assets/projects/greenhorn-quest/05-maldrek.jpg,
        alt: 'Lord Maldrek, in horned armour, swings his sword at Pip in the throne room. His health bar reads Final Boss (He Knows).',
        caption: 'Lord Maldrek, who knows he is the final boss.',
        shape: full,
      }
stats:
  - { value: '10 to 15 min', label: 'to play through' }
  - { value: '0', label: 'frames dropped in 600, at the busiest spots' }
  - { value: '21 MB', label: 'downloaded over a full play-through' }
  - { value: '222', label: 'merged pull requests' }
demo: none
accent: '#2d6a4f'
order: 5
featured: false
status: ready
---
