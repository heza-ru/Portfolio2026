/** Home page copy, shared by the live components and the prerendered HTML. */

export const BIO = 'A multidisciplinary engineer, designer and consultant — passionate about merging design and engineering to craft smooth, interactive experiences. Building digital products with a focus on motion, performance, and lasting purpose.'

/* How a deal goes from first call to signed-off proof. Order matters. */
export const PROCESS = [
    { name: 'Listen', text: 'Technical discovery with the people who have the problem, until the real question shows up.' },
    { name: 'Map',    text: 'A solution design: what connects to what, who uses it, and what can stay as it is.' },
    { name: 'Demo',   text: 'A demonstration built around their work, not a generic product walkthrough.' },
    { name: 'Prove',  text: 'A proof of concept in their own environment, measured against what they asked for.' },
]

export const RECOGNITION = [
    {
        title: 'GitHub For the Love of Code',
        detail: 'Winner in two categories: Tuneminal in Terminal Talent, Netstalgia in World Wide Wonders.',
        when: '2025',
        link: 'https://github.blog/open-source/from-karaoke-terminals-to-ai-resumes-the-winners-of-githubs-for-the-love-of-code-challenge/',
    },
    {
        title: 'Whatfix Top Contributor',
        detail: 'Best Sales Engineer, North America.',
        when: '2025, Q1 and Q2 2026',
    },
    {
        title: 'Consumer Rights Wiki extension',
        detail: 'Two features merged into the FULU Foundation’s open-source browser extension.',
        when: '2026',
        link: 'https://github.com/FULU-Foundation/CRW-Extension/pulls?q=is%3Apr+author%3Aheza-ru+is%3Amerged',
    },
]

/* ─────────────────────────────────────────────────────────────────────────
   PROJECT DATA — used by the home page, /labs/ and the prerendered HTML.
   Fields:
     image       — file name in public/works/ (<image>.avif and <image>-800.avif)
     credit      — upstream project, when this one builds on someone else's work
     comingSoon  — no link yet; `link` is ignored
   ──────────────────────────────────────────────────────────────────────── */
export const WORKS = [
    {
        id: 'peregrination',
        title: 'Pérégrination',
        category: 'WebGL, React Three Fiber',
        year: '2026',
        description: 'Turns a Renaissance painting into a place you can walk through. Step into the School of Athens and hunt for 21 curiosities. Built at Opus Build Day, Bangalore.',
        image: 'peregrination',
        link: 'https://peregrenation.vercel.app/',
        linkLabel: 'Visit site',
    },
    {
        id: 'privasea',
        title: 'Privasea',
        category: 'Go, React, SQLite',
        year: '2026',
        description: 'Finds your personal data on broker sites and automates getting it removed. Scans, requests and evidence all stay on your own machine.',
        image: 'privasea',
        link: 'https://github.com/heza-ru/Privasea',
        linkLabel: 'View on GitHub',
    },
    {
        id: 'disactivity',
        title: 'Disactivity',
        category: 'Tauri, Rust, React',
        year: '2026',
        description: 'A desktop app that shows any game as “Playing” in your social apps, without installing it. My fork can run several games at once, stop them on a timer and be controlled from a phone.',
        credit: { name: 'holasoyender/disactivity', url: 'https://github.com/holasoyender/disactivity' },
        image: 'disactivity',
        link: 'https://github.com/heza-ru/Disactivity',
        linkLabel: 'View on GitHub',
    },
    {
        id: 'gitgrill',
        title: 'GitGrill',
        category: 'React, serverless',
        year: '2025',
        description: 'Enter a GitHub username and a pixel-art debugging duck roasts the profile, commit by commit.',
        image: 'gitgrill',
        link: 'https://gitgrill.netlify.app/',
        linkLabel: 'Visit site',
    },
    {
        id: 'netstalgia',
        title: 'Netstalgia',
        category: 'Next.js, TypeScript',
        year: '2025',
        description: 'A lovingly cursed 90s web app that loads like dial-up, with pop-up ads, a guestbook, a Windows 95 desktop and the dancing baby.',
        image: 'netstalgia',
        link: 'https://netstalgia.netlify.app/',
        linkLabel: 'Visit site',
    },
    {
        id: 'tuneminal',
        title: 'Tuneminal',
        category: 'Go, CLI',
        year: '2025',
        description: 'A karaoke machine for your terminal, with time-synced lyrics, a live audio visualizer and a very forgiving score.',
        image: 'tuneminal',
        link: 'https://github.com/heza-ru/Tuneminal',
        linkLabel: 'View on GitHub',
    },
    {
        id: 'localhost',
        title: 'Project Localhost',
        category: 'Raspberry Pi 5',
        year: '2026',
        description: 'DNS, home automation and a self-hosted LLM running on one Raspberry Pi 5, with no cloud behind it.',
        image: null,
        comingSoon: true,
    },
]
