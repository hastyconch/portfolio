---
title: Claude Trading Desk
tagline: Claude agents research and stage ETF trades on paper, watched on a live trading-floor dashboard.
category: tool
year: '2026'
platforms: [Web dashboard]
problem: I wanted to know whether Claude agents add anything to a simple portfolio, measured carefully and with no real money at risk. Nothing here places a real order, and the research found no reliable edge from LLM trading agents, so the benchmark is plain buy-and-hold.
features:
  - Three paper books run side by side, A a buy-and-hold benchmark, B rules only and C rules plus a Claude overlay, so "does Claude add anything?" is measured as C against B.
  - Four agents, Scout, Strategist, Skeptic and Reporter. The Strategist proposes a trade or says no trade, and the Skeptic can veto it.
  - A lab that replays historical days at adjustable speed and runs walk-forward tests, a locked out-of-sample window, a look-ahead check and a permutation test.
  - A dashboard, the Floor, with the books, tape, decision ledger, risk panel and lab. It is desktop first, works on phones and has a demo mode on fixtures.
  - The dashboard sits behind a password and the repository is private, so there is no public demo.
planned:
  - A read-only link to a brokerage account, in progress.
  - A small real book where agents do everything except the final tap in the broker's phone app.
  - A finance planner alongside the desk.
stack:
  - {
      layer: Engine,
      tech: 'Python 3.12 · FastAPI · SSE · SQLite',
      why: 'The engine runs in a Cloudflare Container and streams to the dashboard.',
    }
  - {
      layer: Dashboard,
      tech: 'React · Vite · Cloudflare Pages',
      why: 'A trading-floor view of everything derived from the ledger.',
    }
  - {
      layer: Agents,
      tech: 'Claude (Haiku, Opus, Sonnet)',
      why: 'Cheaper models read the news and write the report; the strongest proposes trades and a middle model plays skeptic.',
    }
engineering:
  - {
      title: 'Safety lives in code, not in the model',
      body: 'The model proposes. A deterministic risk engine and compliance gate check every order, against a whitelist, a price band, data freshness and position and loss limits. The kill switch is its own module and trips itself at a drawdown limit. Any error fails closed, with no order.',
    }
  - {
      title: 'An append-only ledger',
      body: 'Every decision goes into a hash-chained SQLite ledger, and everything on the dashboard is derived from it.',
    }
  - {
      title: 'Built by agents against a spec',
      body: 'A strategist session plus product, design and coding subagents, with the written spec as their contract. The build came with 166 engine tests and 32 dashboard tests.',
    }
demo: none
accent: '#0f4c4d'
order: 6
featured: false
status: ready
---
