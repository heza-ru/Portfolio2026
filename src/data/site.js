/** Home page copy, shared by the live components and the prerendered HTML. */

/* Two lines on a wide screen, one on a phone */
export const ROLE = ['Sales Engineer', 'at Whatfix, Bengaluru']

export const BIO = 'I’m a Sales Engineer at Whatfix. I joined as an intern in 2023, and now I work with enterprise customers in North America, from the first call to the proof of concept. After hours I build open-source tools and odd websites. Two have won GitHub prizes.'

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
     role        — what I did
     result      — what came of it; only things a visitor can check
     credit      — upstream project, when this one builds on someone else's work
   ──────────────────────────────────────────────────────────────────────── */
export const WORKS = [
    {
        id: 'peregrination',
        title: 'Pérégrination',
        category: 'WebGL, React Three Fiber',
        year: '2026',
        description: 'Turns a Renaissance painting into a place you can walk through, with 21 curiosities to find in the School of Athens.',
        role: 'Concept, design and code, with Claude Opus describing each scene',
        result: 'Built for Opus Build Day, Bengaluru. 24 paintings are open to explore',
        image: 'peregrination',
        log: 24,
        link: 'https://peregrenation.vercel.app/',
        linkLabel: 'Visit site',
    },
    {
        id: 'privasea',
        title: 'Privasea',
        category: 'Go, React, SQLite',
        year: '2026',
        description: 'Finds your personal data on broker sites and automates getting it removed. Everything stays on your own machine.',
        role: 'Designed and built it alone',
        result: 'Released as open source, free to run at home',
        image: 'privasea',
        link: 'https://github.com/heza-ru/Privasea',
        linkLabel: 'View on GitHub',
    },
    {
        id: 'disactivity',
        title: 'Disactivity',
        category: 'Tauri, Rust, React',
        year: '2026',
        description: 'A desktop app that shows any game as “Playing” in your social apps, without installing it.',
        role: 'My own fork: several games at once, timers and control from a phone',
        result: 'Over 700 downloads and 50 stars on GitHub',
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
        role: 'Designed and built it alone, in two days',
        result: 'Live, and still roasting',
        image: 'gitgrill',
        link: 'https://gitgrill.netlify.app/',
        linkLabel: 'Visit site',
    },
    {
        id: 'netstalgia',
        title: 'Netstalgia',
        category: 'Next.js, TypeScript',
        year: '2025',
        description: 'A lovingly cursed 90s web app that loads like dial-up, with pop-up ads, a guestbook and the dancing baby.',
        role: 'Designed and built it alone',
        result: 'A winner in GitHub’s For the Love of Code, World Wide Wonders',
        image: 'netstalgia',
        log: 3,
        link: 'https://netstalgia.netlify.app/',
        linkLabel: 'Visit site',
    },
    {
        id: 'tuneminal',
        title: 'Tuneminal',
        category: 'Go, CLI',
        year: '2025',
        description: 'A karaoke machine for your terminal, with time-synced lyrics, an animated visualizer and a very forgiving score.',
        role: 'Designed and built it alone, in two days',
        result: 'A winner in GitHub’s For the Love of Code, Terminal Talent',
        image: 'tuneminal',
        log: 2,
        link: 'https://github.com/heza-ru/Tuneminal',
        linkLabel: 'View on GitHub',
    },
]
