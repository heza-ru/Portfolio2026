/**
 * Creates hero.avif for any article that has a newer hero.png, and hero-836.avif for phones and
 * cards. Then records the pixel size of every image in logs/articles/{id}/images/, so
 * pages can reserve the space before an image loads. logIndex.js uses the same list to find which
 * articles have a title image. Runs before every build; for `npm run dev`, run it by hand:
 *   node src/utils/update-log-image-sizes.mjs
 */
import { existsSync, readdirSync, statSync, writeFileSync } from 'fs'
import { dirname, resolve } from 'path'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

const here = dirname(fileURLToPath(import.meta.url))
const articles = resolve(here, '../../logs/articles')
const sizes = {}

/** True when `file` must be made again from `source`. */
function isOlder(file, source) {
    if (!existsSync(source)) return false
    return !existsSync(file) || statSync(file).mtimeMs < statSync(source).mtimeMs
}

for (const id of readdirSync(articles).sort((a, b) => a - b)) {
    const dir = resolve(articles, id, 'images')
    if (!existsSync(dir)) continue
    const png = resolve(dir, 'hero.png')
    const avif = resolve(dir, 'hero.avif')
    const small = resolve(dir, 'hero-836.avif')
    if (isOlder(avif, png)) {
        await sharp(png).resize(1672, 941, { fit: 'cover' }).avif({ quality: 70 }).toFile(avif)
    }
    if (isOlder(small, avif)) await sharp(avif).resize(836).avif({ quality: 70 }).toFile(small)
    for (const file of readdirSync(dir).sort()) {
        /* PNGs are sources; the build does not ship them (see vite.config.js). */
        if (!/\.(avif|webp|jpe?g|gif|svg)$/i.test(file)) continue
        const { width, height } = await sharp(resolve(dir, file)).metadata()
        sizes[`/logs/articles/${id}/images/${file}`] = [width, height]
    }
}

writeFileSync(resolve(here, 'logImageSizes.json'), `${JSON.stringify(sizes, null, 4)}\n`)
console.log(`[log-image-sizes] ${Object.keys(sizes).length} images`)
