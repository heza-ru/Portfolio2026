/** Home page copy, shared by the live components and the prerendered HTML. */

export const BIO = 'A multidisciplinary engineer, designer and consultant — passionate about merging design and engineering to craft smooth, interactive experiences. Building digital products with a focus on motion, performance, and lasting purpose.'

/* ─────────────────────────────────────────────────────────────────────────
   PROJECT DATA
   Fields:
     image / gif  — URL (external or public/works/<name>.jpg)
     comingSoon   — shows an overlay instead of linking out
   ──────────────────────────────────────────────────────────────────────── */
export const WORKS = [
    {
        id: 1,
        title: 'Tuneminal',
        category: 'CLI · Go',
        year: '2025',
        description: 'A lightweight open-source karaoke machine for your terminal — play songs, follow scrolling lyrics, and sing from the command line. With time-synced lyrics, an animated visualizer and a very forgiving score.',
        image: 'https://opengraph.githubassets.com/tuneminal/heza-ru/Tuneminal',
        gif:   'https://opengraph.githubassets.com/tuneminal-hover/heza-ru/Tuneminal',
        link:  'https://github.com/heza-ru/Tuneminal',
        comingSoon: false,
    },
    {
        id: 2,
        title: 'Netstalgia',
        category: 'Web · Next.js',
        year: '2025',
        description: 'A lovingly cursed 90s-style web app that loads like dial-up. Complete with pixel-art loading bars, pop-up ads, a guestbook, Windows 95 desktop, and the iconic dancing baby GIF.',
        image: 'https://raw.githubusercontent.com/heza-ru/Netstalgia/main/public/assets/screenshots/nsdesktopscreen.png',
        gif:   'https://raw.githubusercontent.com/heza-ru/Netstalgia/main/public/assets/screenshots/nswebpageabout.png',
        link:  'https://netstalgia.netlify.app',
        comingSoon: false,
    },
    {
        id: 3,
        title: 'Project Localhost',
        category: 'Infrastructure · RPi',
        year: '2026',
        description: 'A Raspberry Pi 5 local infrastructure stack running DNS resolution, home automation, and a fully self-hosted LLM — entirely on your own hardware, zero cloud dependency.',
        image: 'https://opengraph.githubassets.com/localhost/heza-ru/Project-Localhost',
        gif:   'https://opengraph.githubassets.com/localhost/heza-ru/Project-Localhost',
        link:  'https://github.com/heza-ru/Project-Localhost',
        comingSoon: true,
    },
]
