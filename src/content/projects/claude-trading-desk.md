---
title: Claude Trading Desk
tagline: Claude agents trade my real brokerage account. They research, decide and send each order to my phone for a one-tap approval.
category: tool
year: '2026'
platforms: [Web dashboard, Brokerage account]
problem: I wanted Claude to run part of my actual portfolio, not a simulation. The desk is connected to my Questrade account with real money in it. Each market day Claude agents read the market, decide whether to buy, sell or hold, and send the order to the account. Questrade requires a person to approve every order, so the final step is a tap on my phone.
features:
  - Claude makes the call. A Strategist agent (Opus) proposes a trade or says no trade, and a Skeptic agent (Sonnet) can veto it. The Scout and Reporter roles run on fixed rules for now.
  - Real orders, one tap. An approved decision goes to Questrade as a day limit order for whole shares, and I approve it in the Questrade app. The desk then tracks the order and records the fill.
  - Runs itself every weekday. A morning check tests the engine, account data, prices and kill switch before the open, redeploys once if something is down, and opens an alert if it still fails. A Cloudflare schedule starts it.
  - Connected to my real Questrade account. A sync on my Mac reads balances, positions and fills every minute in market hours, and the desk plans from the account as it actually is.
  - A trading-floor dashboard, the Floor, shows the real book, the decision ledger with each agent's reasoning, the risk panel and performance since the start.
  - Two paper books, buy-and-hold and rules-only, run beside the real one so I can see whether Claude's decisions beat doing nothing.
  - The dashboard sits behind a sign-in and the repository is private, so there is no public demo.
planned:
  - A personal finance planner alongside the desk.
  - Unattended execution with a broker that allows it, only after the go, hold and stop gates I set in advance are met.
stack:
  - {
      layer: Engine,
      tech: 'Python 3.12 · FastAPI · SSE · SQLite',
      why: 'The engine runs in a Cloudflare Container and streams to the dashboard.',
    }
  - {
      layer: Broker,
      tech: 'Questrade MCP · Claude Code · desk-sync',
      why: 'A small client on my Mac reads the account and sends each approved order through Questrade, so the broker sign-in never leaves my machine.',
    }
  - {
      layer: Dashboard,
      tech: 'React · Vite · Cloudflare Pages',
      why: 'A trading-floor view of everything derived from the ledger.',
    }
  - {
      layer: Agents,
      tech: 'Claude (Opus, Sonnet)',
      why: 'The strongest model proposes trades and a cheaper one argues against them.',
    }
engineering:
  - {
      title: 'Claude decides, code guards the money',
      body: 'The agents make the decision. A deterministic risk engine then checks every order against a whitelist of ETFs, a price band, quote freshness, and position, turnover and loss limits. The kill switch is its own module and trips itself at a drawdown limit. Any error fails closed, with no order.',
    }
  - {
      title: 'An order goes out exactly once',
      body: 'A guard lets Claude Code make only one call, the order with exactly the arguments on its ticket, once. An unclear result is reported as "check the Questrade app" and never retried, and stale account data means no real orders that day. If the engine restarts partway through a day, it finishes that day from the ledger instead of starting over.',
    }
  - {
      title: 'An append-only ledger',
      body: 'Every decision goes into a hash-chained SQLite ledger, and everything on the dashboard is derived from it.',
    }
  - {
      title: 'Built by agents against a spec',
      body: 'A strategist session plus product, design and coding subagents, with the written spec as their contract. The build came with 166 engine tests and 32 dashboard tests.',
    }
clip:
  src: /clips/claude-trading-desk.webp
  alt: "The Floor in demo mode on fixture data: the replay steps through trading days as the book values move, then the Decision Ledger lists each day's call, then back to the Floor."
cover:
  frame: browser
  backdrop: '#0f4c4d'
  mockup: true
  image: ../../assets/projects/claude-trading-desk/01-floor.webp
  alt: 'The Floor, the desk dashboard in demo mode: a book value of about 1,047 CAD against a benchmark, a performance chart of three books, a ticker tape, the action queue and a labelled DEMO, FIXTURE DATA badge.'
gallery:
  title: 'Screens'
  intro: 'The dashboard in demo mode. Every number on these screens is invented.'
  items:
    - {
        image: ../../assets/projects/claude-trading-desk/02-ledger-reasoning.webp,
        alt: 'A day in the decision ledger: the ranked signals, the rules and overlay proposals, and the Scout, Strategist and Skeptic messages explaining the call.',
        caption: "The decision ledger, with each agent's reasoning, on invented demo data.",
        shape: wide,
      }
    - {
        image: ../../assets/projects/claude-trading-desk/03-orders-agents.webp,
        alt: 'The lower Floor: orders filled or blocked by the gates with the reason, the four agents with their model and cost, and the allocation against target.',
        caption: 'Orders, the gates that blocked some, and the agents, on invented demo data.',
        shape: wide,
      }
flow:
  - Scout sums up the prices
  - Strategist proposes a trade
  - Skeptic can veto it
  - Risk engine checks the order
  - I approve it on my phone
stats:
  - { value: '2', label: 'Claude agents: one proposes, one can veto' }
  - { value: '1 tap', label: 'to approve each real order' }
  - { value: '4', label: 'orders a day, at most' }
demo: none
accent: '#0f4c4d'
order: 4
featured: false
status: ready
---
