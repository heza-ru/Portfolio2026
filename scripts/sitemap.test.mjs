/** Checks the built site (dist/) against its sitemap. Skipped when there is no build. */
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const dist = resolve(dirname(fileURLToPath(import.meta.url)), '../dist')
const skip = !existsSync(resolve(dist, 'sitemap.xml')) && 'run `npm run build` first'
const read = path => readFileSync(resolve(dist, path), 'utf8')
const all = (text, pattern) => [...text.matchAll(pattern)].map(m => m[1])

/** Every index.html in dist that search engines may index. */
function indexablePages() {
    return readdirSync(dist, { recursive: true, withFileTypes: true })
        .filter(f => f.isFile() && f.name.endsWith('.html'))
        .map(f => relative(dist, resolve(f.parentPath ?? f.path, f.name)))
        .filter(file => !/name="robots"\s+content="[^"]*noindex/.test(read(file)))
}

test('the sitemap lists exactly the indexable pages, by canonical URL', { skip }, () => {
    const listed = all(read('sitemap.xml'), /<loc>([^<]+)<\/loc>/g)
    const canonicals = indexablePages().map(file => {
        const canonical = read(file).match(/rel="canonical"\s+href="([^"]+)"/)?.[1]
        const path = `/${file.replace(/index\.html$/, '')}`
        assert.equal(canonical && new URL(canonical).pathname, path, `${file}: wrong canonical`)
        return canonical
    })
    assert.deepEqual([...listed].sort(), canonicals.sort())
})

test('every sitemap image exists and is shown on its page', { skip }, () => {
    for (const entry of all(read('sitemap.xml'), /<url>([\s\S]*?)<\/url>/g)) {
        const page = new URL(entry.match(/<loc>([^<]+)/)[1]).pathname
        const html = read(`.${page}index.html`)
        for (const image of all(entry, /<image:loc>([^<]+)/g)) {
            const { pathname } = new URL(image)
            assert.ok(existsSync(resolve(dist, `.${pathname}`)), `${pathname}: file missing`)
            assert.ok(html.includes(pathname), `${pathname}: not on ${page}`)
        }
    }
})

test('lastmod dates are real dates and never in the future', { skip }, () => {
    /* A day of slack: the build machine may be in an earlier time zone than the author. */
    const limit = new Date(Date.now() + 864e5).toISOString().slice(0, 10)
    const dates = all(read('sitemap.xml'), /<lastmod>([^<]+)/g)
    assert.ok(dates.length > 0)
    for (const date of dates) {
        assert.match(date, /^\d{4}-\d{2}-\d{2}$/)
        assert.equal(new Date(date).toISOString().slice(0, 10), date)
        assert.ok(date <= limit, `${date} is in the future`)
    }
})
