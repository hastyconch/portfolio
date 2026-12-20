// Shared content model. Every design direction renders the same collections, so the owner's
// picks can mix slots from different directions without touching content.
import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** `ready` = real copy; `placeholder` = owner input pending (never rendered: such content is hidden). */
const status = z.enum(['ready', 'placeholder']);

const profile = defineCollection({
  loader: file('src/content/profile.json'),
  schema: z.object({
    name: z.string(),
    headline: z.string(),
    location: z.string(),
    roleLine: z.string(),
    links: z.array(z.object({ label: z.string(), href: z.string() })),
    status,
  }),
});

// The music story: one entry. Constitution art. 3 covers people as well as clients, so the
// collaborator is named only when `named` is true (their consent); otherwise "a friend".
const music = defineCollection({
  loader: file('src/content/music.json'),
  schema: z.object({
    story: z.array(z.string()).min(1), // paragraphs
    releasedAs: z.string().optional(), // artist name on streaming services
    collaborator: z.object({ name: z.string(), named: z.boolean() }),
    links: z.array(z.object({ label: z.string(), href: z.string().url() })).default([]),
    status,
  }),
});

const work = defineCollection({
  loader: glob({ pattern: '*.md', base: 'src/content/work' }),
  schema: z.object({
    title: z.string(),
    short: z.string().optional(), // the header crumb's name for it; falls back to title
    sector: z.string(),
    kicker: z.string(), // one-line framing for cards
    years: z.string(),
    role: z.string(),
    summary: z.string(),
    contributions: z.array(z.string()),
    outcomes: z.array(z.string()).default([]),
    skills: z.array(z.string()),
    demo: z.enum(['airline', 'grocer', 'scheduler', 'pipeline', 'none']).default('none'),
    demoFrame: z.enum(['phone', 'desktop', 'diagram', 'none']).default('none'),
    order: z.number(),
    status,
  }),
});

const stackItem = z.object({ layer: z.string(), tech: z.string(), why: z.string() });

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: 'src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      tagline: z.string(),
      category: z.enum(['app', 'game', 'tool']),
      year: z.string(),
      platforms: z.array(z.string()),
      live: z.string().url().optional(), // the running app, when it has a public address (rendered as "Visit the live site")
      problem: z.string(),
      features: z.array(z.string()),
      planned: z.array(z.string()).default([]), // honesty: roadmap items, labelled as planned
      stack: z.array(stackItem),
      engineering: z.array(z.object({ title: z.string(), body: z.string() })),
      demo: z.enum(['billable', 'mahjong', 'none']),
      accent: z.string(), // brand-ish colour for cards; must pass contrast when used for text
      order: z.number(),
      featured: z.boolean().default(false),
      // The project's own screen, shown on its card and as the case-study hero, in a device
      // frame on a backdrop from the app's palette. `image` is a committed screenshot; `slot`
      // names a file the owner drops into src/assets/projects/<id>/ (see the README there).
      // With neither, the card shows a designed title mark, never a placeholder.
      cover: z
        .object({
          // game = pixel art (lossless, pixelated); console = the same bezel for 3D or photographic art
          frame: z.enum(['phone', 'browser', 'game', 'console']),
          backdrop: z.string(), // a colour from the app's own palette
          image: image().optional(),
          slot: z.string().optional(),
          alt: z.string(),
          mockup: z.boolean().default(false), // a designed mock-up, labelled as one
        })
        .optional(),
      // A 6 to 10 second loop of the product in use (an animated WebP in public/clips/), laid over
      // the cover on demand. It must show the real product, recorded from it.
      clip: z.object({ src: z.string().startsWith('/clips/'), alt: z.string() }).optional(),
      // Optional gallery of screenshots: the app's screens, or the making-of story for this site.
      gallery: z
        .object({
          title: z.string(),
          intro: z.string(),
          items: z.array(
            z.object({
              image: image().optional(),
              slot: z.string().optional(), // owner drop-in file name, as for `cover`
              alt: z.string(),
              caption: z.string(),
              shape: z.enum(['full', 'wide', 'tall']).default('wide'),
            }),
          ),
        })
        .optional(),
      // No screenshot: the steps of how it works, drawn in place of the cover (3 to 6, short).
      flow: z.array(z.string()).min(3).max(6).optional(),
      // Headline numbers, each one already stated in the project's own copy or its sources.
      stats: z
        .array(z.object({ value: z.string(), label: z.string() }))
        .max(4)
        .optional(),
      status,
    }),
});

const songs = defineCollection({
  loader: glob({ pattern: '*.md', base: 'src/content/songs' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      year: z.string(),
      art: image().optional(), // album art; the artColors gradient stands in until it arrives
      artAlt: z.string().optional(),
      credits: z.string(),
      // A song by another artist that features me: listed under “Appears on”, no page or lyrics.
      feature: z.boolean().default(false),
      release: z.string().optional(), // e.g. 'Single · Aug 2020 · later on the Misfits EP'
      spotify: z.string().url().optional(),
      youtube: z.string().url().optional(),
      artColors: z.tuple([z.string(), z.string()]), // gradient stand-in until album art arrives
      meaning: z.string().default(''),
      lyrics: z
        .array(
          z.object({
            section: z.string().optional(), // "Verse 1", "Chorus"…
            stanza: z.boolean().optional(), // start a new stanza here without a section label
            line: z.string(),
            note: z.string().optional(), // annotation shown when the line is selected
          }),
        )
        .default([]),
      order: z.number(),
      status,
    }),
});

const resume = defineCollection({
  loader: file('src/content/resume.json'),
  schema: z.object({
    summary: z.string(),
    experience: z.array(
      z.object({
        org: z.string(),
        title: z.string(),
        start: z.string().optional(),
        end: z.string().optional(),
        bullets: z.array(z.string()),
      }),
    ),
    capabilities: z.array(z.object({ group: z.string(), items: z.array(z.string()) })),
    education: z.array(z.object({ school: z.string(), detail: z.string() })).default([]),
    status,
  }),
});

export const collections = { profile, music, work, projects, songs, resume };
