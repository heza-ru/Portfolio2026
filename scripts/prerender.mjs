/**
 * Runs after `vite build`: writes real HTML into every page's empty #root so content is
 * present without JavaScript, and creates 1200×630 JPEG share images from article heroes.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { dirname, resolve } from 'path'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { createServer } from 'vite'
import { POSTS } from '../src/data/logPosts.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const EMPTY_ROOT = '<div id="root"></div>'

const vite = await createServer({
    root,
    appType: 'custom',
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false, ws: false },
    optimizeDeps: { noDiscovery: true },
})
try {
    const { renderPages } = await vite.ssrLoadModule('/src/prerender.jsx')
    for (const [file, markup] of Object.entries(await renderPages())) {
        const path = resolve(root, 'dist', file)
        const page = readFileSync(path, 'utf8')
        if (!page.includes(EMPTY_ROOT)) throw new Error(`${file}: empty #root not found`)
        writeFileSync(path, page.replace(EMPTY_ROOT, () => `<div id="root">${markup}</div>`))
    }
} finally {
    await vite.close()
}

/* The home page carries its own styles, so nothing has to arrive before it can
   paint. The switched-off link is never fetched: it tells Vite's loader that the
   sheet is already here, or a lazy chunk would add it again, in the wrong order. */
{
    const path = resolve(root, 'dist/index.html')
    let inlined = 0
    const page = readFileSync(path, 'utf8').replace(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+)"[^>]*>/g, (_, href) => {
        const css = readFileSync(resolve(root, `dist${href}`), 'utf8')
        if (/<\/style|url\((?!["']?(\/|https:|data:|#))/i.test(css)) throw new Error(`${href} cannot be inlined`)
        inlined++
        return `<style>${css}</style><link rel="stylesheet" href="${href}" disabled>`
    })
    if (!inlined) throw new Error('index.html: no stylesheet found')
    writeFileSync(path, page)
}

/** Share card for articles that have no hero.avif yet: the title on the site's background. */
function titleCard(title) {
    const lines = ['']
    for (const word of title.split(' ')) {
        const next = `${lines.at(-1)} ${word}`.trim()
        if (next.length > 26) lines.push(word)
        else lines[lines.length - 1] = next
    }
    const size = lines.length > 4 ? 64 : 76
    const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    const top = 330 - ((lines.length - 1) * size * 1.12) / 2
    const text = lines
        .map((l, i) => `<text x="80" y="${top + i * size * 1.12}" font-size="${size}" font-weight="700" fill="#F0EDE8">${esc(l)}</text>`)
        .join('')
    return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="Helvetica Neue, Helvetica, Arial, sans-serif"><rect width="1200" height="630" fill="#0A0A0A"/>${text}<text x="80" y="566" font-size="28" fill="#A5A19A">Mohammad Haider · haider.digital/logs</text></svg>`)
}

for (const { id, title } of POSTS.filter((p) => p.status === 'published')) {
    const hero = resolve(root, `logs/articles/${id}/images/hero.avif`)
    const out = resolve(root, `dist/logs/articles/${id}/images/og.jpg`)
    mkdirSync(dirname(out), { recursive: true })
    const source = existsSync(hero) ? hero : titleCard(title)
    await sharp(source).resize(1200, 630, { fit: 'cover', position: 'top' }).jpeg({ quality: 82 }).toFile(out)
}
console.log('[prerender] static HTML written to dist')
