/** Everything the Logs pages derive from POSTS: order, topics, months, related and neighbours. */
import { POSTS } from '../data/logPosts'
import imageSizes from './logImageSizes.json'
import { formatStoryMonth } from './logFormat'

/** A title image is picked up from the article's folder; `image` in POSTS overrides it. */
function withHero(post) {
    const hero = `/logs/articles/${post.id}/images/hero.avif`
    if (post.image || !imageSizes[hero]) return post
    return { ...post, image: hero, imageSize: imageSizes[hero] }
}

/** Published posts, newest first. Drafts never leave this file. */
export const PUBLISHED = POSTS
    .filter(p => p.status === 'published')
    .map(withHero)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)

export function slugify(text) {
    return text
        .toLowerCase()
        .replace(/['’‘"“”]/g, '')
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-+|-+$/g, '')
}

const SECTION_ORDER = ['AI', 'Developer Culture', 'Web Engineering', 'Ownership']

/** [{ slug, label, count }] for sections in use, in a fixed order. Empty until posts have a `section`. */
export const SECTIONS = [
    ...new Set([...SECTION_ORDER, ...PUBLISHED.map(p => p.section).filter(Boolean)]),
]
    .map(label => ({
        slug: slugify(label),
        label,
        count: PUBLISHED.filter(p => p.section === label).length,
    }))
    .filter(s => s.count > 0)

/**
 * What `/logs/#<slug>` shows: a section, or a tag used by at least two articles.
 * null for anything else, so an unknown hash just shows the full page.
 */
export function getTopic(slug) {
    if (!slug) return null
    const section = SECTIONS.find(s => s.slug === slug)
    if (section) {
        return { ...section, posts: PUBLISHED.filter(p => p.section === section.label) }
    }
    const posts = PUBLISHED.filter(p => p.tags.some(t => slugify(t) === slug))
    if (posts.length < 2) return null
    return { slug, label: posts[0].tags.find(t => slugify(t) === slug), count: posts.length, posts }
}

/** [{ month: 'May 2026', posts }] keeping the given order. */
export function groupByMonth(posts) {
    const groups = []
    for (const post of posts) {
        const month = formatStoryMonth(post.date)
        if (groups.at(-1)?.month !== month) groups.push({ month, posts: [] })
        groups.at(-1).posts.push(post)
    }
    return groups
}

/** Up to `limit` posts sharing a section or tags; more in common first, then newest. */
export function relatedPosts(post, limit = 3) {
    const tags = new Set(post.tags.map(slugify))
    return PUBLISHED
        .filter(p => p.id !== post.id)
        .map(p => ({
            p,
            score: p.tags.filter(t => tags.has(slugify(t))).length
                + (post.section && p.section === post.section ? 2 : 0),
        }))
        .filter(({ score }) => score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(({ p }) => p)
}

/** Neighbours in publishing order. */
export function adjacentPosts(post) {
    const i = PUBLISHED.findIndex(p => p.id === post.id)
    return { newer: PUBLISHED[i - 1] ?? null, older: PUBLISHED[i + 1] ?? null }
}

/** src, srcset and size attributes for a title image; `sizes` is how wide the layout shows it. */
export function heroImage(post, sizes) {
    const small = post.image.replace(/hero\.avif$/, 'hero-836.avif')
    return {
        src: post.image,
        ...(small !== post.image && imageSizes[small] && {
            srcSet: `${small} 836w, ${post.image} 1672w`,
            sizes,
        }),
        ...imageDimensions(post.image, post.imageSize),
    }
}

/** width/height attributes for an article image, or {} when its size is not recorded. */
export function imageDimensions(src, size = imageSizes[src]) {
    return size ? { width: size[0], height: size[1] } : {}
}
