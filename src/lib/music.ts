// Helpers shared by the home Music section and the /music/<id>/ pages.
import type { Music } from './content';

export function spotifyEmbed(u?: string) {
  const m = u?.match(/open\.spotify\.com\/(track|album|playlist)\/([A-Za-z0-9]+)/);
  return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : undefined;
}

export function youtubeEmbed(u?: string) {
  const m = u?.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : undefined;
}

/**
 * Constitution art. 3 covers people too: the collaborator is named only when
 * `music.collaborator.named` is true (their consent). Otherwise every mention of the name in
 * displayed copy becomes "a friend" ("my friend Sam and I" → "a friend and I").
 */
export function voice(music: Music): (text: string) => string {
  const { name, named } = music.collaborator;
  if (named || !name.trim()) return (text) => text;
  const esc = name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\b(?:(?:my|our) friend\\s+)?${esc}\\b`, 'gi');
  return (text) =>
    text.replace(re, (_m, offset: number, whole: string) =>
      /(^|[.!?]\s+)$/.test(whole.slice(0, offset)) ? 'A friend' : 'a friend',
    );
}

/** The album "I'm Artificial": ten tracks served from /audio/im-artificial/ (loaded only on play). */
export const album = {
  title: "I'm Artificial",
  href: '/music/im-artificial/',
  original: 'https://im-artificial.pages.dev',
  blurb:
    'Ten songs made with AI music tools (Suno). Play the whole album here, on this site, with no account and nothing to install.',
  tracks: [
    ['Dress Code', '01-dress-code.mp3', 121],
    ['Heat Prevention', '02-heat-prevention.mp3', 89],
    ["I'm Afraid", '03-im-afraid.mp3', 55],
    ['Stage Fright', '04-stage-fright.m4a', 113],
    ['Interrogation', '05-interrogation.mp3', 179],
    ['Never Have I Ever', '06-never-have-i-ever.mp3', 101],
    ['Right Side', '07-right-side.mp3', 170],
    ['La La Land', '08-la-la-land.mp3', 157],
    ['So Alluring', '09-so-alluring.mp3', 57],
    ['Often', '10-often.mp3', 80],
  ].map(([title, file, seconds]) => ({
    title: title as string,
    src: `/audio/im-artificial/${file}`,
    seconds: seconds as number,
  })),
};

/** A song gets its own page only when it has something to show beyond the streaming link. */
export function hasPage(d: { lyrics: unknown[]; meaning?: string }): boolean {
  return d.lyrics.length > 0 || Boolean(d.meaning?.trim());
}
