/**
 * Writes public/robots.txt, public/sitemap.xml and public/logs/feed.xml before production builds.
 * Set VITE_SITE_URL in .env (or the environment) to your canonical origin, e.g. https://yoursite.com
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { POSTS } from '../src/data/logPosts.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')

function readEnvSiteUrl() {
    try {
        const raw = readFileSync(resolve(root, '.env'), 'utf8')
        const line = raw.split('\n').find((l) => l.trim().startsWith('VITE_SITE_URL='))
        if (!line) return null
        const v = line.split('=').slice(1).join('=').trim()
        return v.replace(/^["']|["']$/g, '') || null
    } catch {
        return null
    }
}

const siteUrl  = (process.env.VITE_SITE_URL || readEnvSiteUrl() || 'https://haider.digital').replace(/\/$/, '')

const published = POSTS.filter((p) => p.status === 'published')
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)

/** The title image, then every image the article shows, in reading order. */
function articleImages(id) {
    const dir = `/logs/articles/${id}`
    const markdown = readFileSync(resolve(root, `.${dir}/article.md`), 'utf8')
    const inline = [...markdown.matchAll(/!\[[^\]]*\]\((?:\.\/)?(images\/[^)\s]+)/g)].map((m) => m[1])
    return [...new Set(['images/hero.avif', ...inline])]
        .map((file) => `${dir}/${file}`)
        .filter((path) => existsSync(resolve(root, `.${path}`)))
}

const xml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/* Real change dates, not the build date: Google only trusts lastmod when it is accurate.
   Bump HOME, LABS and LOGS when that page itself changes. Home and Logs also list articles, so
   they move forward by themselves when a newer one is published. */
const HOME = '2026-12-26'
const LABS = '2026-12-26'
const LOGS = '2026-12-26'
const newest = published[0].date
const latest = (a, b) => (a > b ? a : b)

const pages = [
    ['/', latest(HOME, newest), []],
    ['/labs/', LABS, []],
    ['/logs/', latest(LOGS, newest), []],
    ...published.map((p) => [`/logs/${p.id}/`, p.lastmod, articleImages(p.id)]),
]

/* The disallowed paths are decoys (src/shield.js). Listing them keeps well-behaved crawlers out. */
const robots = `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/
Disallow: /backup/
Disallow: /internal/

Sitemap: ${siteUrl}/sitemap.xml
`

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${pages.map(([path, lastmod, images]) => `  <url>
    <loc>${siteUrl}${path}</loc>
    <lastmod>${lastmod}</lastmod>${images.map((src) => `
    <image:image>
      <image:loc>${xml(siteUrl + src)}</image:loc>
    </image:image>`).join('')}
  </url>`).join('\n')}
</urlset>
`

const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>Logs by Mohammad Haider</title>
  <link>${siteUrl}/logs/</link>
  <description>Stories about AI agents, coding tools, security and ownership, plus projects built from scratch.</description>
  <language>en-US</language>
  <atom:link href="${siteUrl}/logs/feed.xml" rel="self" type="application/rss+xml"/>
${published.map((p) => `  <item>
    <title>${xml(p.title)}</title>
    <link>${siteUrl}/logs/${p.id}/</link>
    <guid>${siteUrl}/logs/${p.id}/</guid>
    <pubDate>${new Date(`${p.date}T09:00:00+05:30`).toUTCString()}</pubDate>
    <category>${xml(p.section)}</category>
    <description>${xml(p.excerpt)}</description>
  </item>`).join('\n')}
</channel>
</rss>
`

mkdirSync(resolve(root, 'public', 'logs'), { recursive: true })
writeFileSync(resolve(root, 'public', 'logs', 'feed.xml'), feed)
writeFileSync(resolve(root, 'public', 'robots.txt'), robots)
writeFileSync(resolve(root, 'public', 'sitemap.xml'), sitemap)

console.log(`[generate-seo] SITE_URL=${siteUrl} → robots.txt, sitemap.xml, logs/feed.xml`)
