---
title: Nakullion
tagline: A Christmas party game where the rarer your answer, the farther your Santa flies.
category: game
year: '2026'
platforms: [Web, Phones, Big screen]
live: https://nakullion.pages.dev
problem: I wanted a game that a whole Christmas party could play together, with nothing to install and nobody sitting out. One laptop or TV shows the flight and everyone joins on their own phone. Each question asks you to name something, and the rarest answers fly the farthest.
features:
  - One flight from Toronto to the North Pole, with up to 80 players in a room. The host picks 10 or 20 questions.
  - Join by scanning a code or typing four letters. There is no app and no account.
  - A solo mode for one player, with the same rules and the same flight.
  - Distance depends on how rare an answer really is as well as how many people in the room gave it, so a joke word can't win every question.
  - Different spellings and wordings count as one answer. The game fixes or asks about typos, and shows you what it changed.
  - A podium, awards and a flight log of every answer you gave at the end.
stack:
  - {
      layer: Frontend,
      tech: 'React · TypeScript · PixiJS',
      why: 'React handles the questions and lists; PixiJS draws the scenery and a sky full of sleighs.',
    }
  - {
      layer: Live rooms,
      tech: 'Cloudflare Durable Objects',
      why: 'Each game is one small server that keeps the clock, the answers and the score, so every screen agrees.',
    }
  - {
      layer: Answer judge,
      tech: 'Workers AI (Gemma)',
      why: 'Rules on answers the prepared lists have never seen, with a time limit and a fallback so the party never waits on it.',
    }
  - {
      layer: Hosting,
      tech: 'Cloudflare Workers and Pages',
      why: 'The app and its server ship together at one address.',
    }
engineering:
  - {
      title: 'The room decides, the screens draw',
      body: 'Phones and the big screen only show what the room tells them. Answers stay on the server until the reveal, so nobody can peek at them in the browser.',
    }
  - {
      title: 'Rehearsed with pretend players',
      body: 'A script fills a room with 70 simulated phones that make typos, drop out and rejoin, and checks that no answer is lost and every screen agrees on the score.',
    }
  - {
      title: 'AI with a deadline',
      body: 'The judge gets three and a half seconds per answer. What a player types is treated as data, and the judge is told to reject any answer that tries to give it instructions.',
    }
clip:
  src: /clips/nakullion.webp
  alt: 'The big screen in a game of 43: for "Name a hot drink", the Santas fly out by distance, then the most common answer and the farthest one are called out.'
cover:
  frame: console
  backdrop: '#22386b'
  image: ../../assets/projects/nakullion/01-title.webp
  alt: 'The Nakullion title screen: Santa in a purple turban rides a teal sleigh pulled by a curly-haired dog over a snowy Toronto at night.'
gallery:
  title: 'Screens'
  intro: 'Captured from the game running on my laptop, with simulated players.'
  items:
    - {
        image: ../../assets/projects/nakullion/02-question.webp,
        alt: 'The big screen during a question, "Name a hot drink", with a timer and rows of named Santas over Toronto. The ones still thinking are faded.',
        caption: 'The big screen: Santas light up as their players lock in.',
        shape: wide,
      }
    - {
        image: ../../assets/projects/nakullion/03-results.webp,
        alt: 'The results of "Name something you would find at a house party": Santas spread out by distance, with snacks the most common answer and a mechanical bull the farthest at 1,000 km.',
        caption: 'The reveal: common answers stay close, rare ones fly.',
        shape: wide,
      }
    - {
        image: ../../assets/projects/nakullion/04-phones.webp,
        alt: 'Two phone screens: typing "Plastic covered sofa" as an answer, then the result, plus 1,000 km because only one player said it.',
        caption: 'On a phone: one answer, then how far it took you.',
        shape: wide,
      }
stats:
  - { value: '80', label: 'players in a room, at most' }
  - { value: '10 or 20', label: 'questions in a flight' }
  - { value: '1,000 km', label: 'for the rarest answers' }
demo: none
accent: '#22386b'
order: 6
featured: false
status: ready
---
