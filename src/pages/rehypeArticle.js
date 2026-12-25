/**
 * Rehype plugin for article Markdown:
 *  - h2/h3 get ids; h2s are pushed to `options.toc` as { id, text }
 *  - an image, table or code block followed by an all-italic paragraph becomes <figure> + <figcaption>
 *  - other all-italic paragraphs (update notes) get data-note
 *  - a leading heading that repeats the page title is dropped, since the page header prints it
 */
import { slugify } from '../utils/logIndex'

const isBlank = n => n.type === 'text' && !n.value.trim()
const isEl = (n, tag) => n?.type === 'element' && n.tagName === tag
const textOf = n => (n.type === 'text' ? n.value : (n.children ?? []).map(textOf).join(''))
const el = (tagName, children, properties = {}) => ({ type: 'element', tagName, properties, children })

/** The <em> of a paragraph that is entirely italic, else null. */
function soleEmphasis(node) {
    if (!isEl(node, 'p')) return null
    const kids = node.children.filter(n => !isBlank(n))
    return kids.length === 1 && isEl(kids[0], 'em') ? kids[0] : null
}

/** What a figure would wrap: the images of an image-only paragraph, a table or a code block. */
function figureContent(node) {
    if (isEl(node, 'table') || isEl(node, 'pre')) return [node]
    if (!isEl(node, 'p')) return null
    const kids = node.children.filter(n => !isBlank(n))
    return kids.length && kids.every(k => isEl(k, 'img')) ? kids : null
}

export function rehypeArticle({ title, toc }) {
    return tree => {
        const nodes = tree.children.filter(n => !isBlank(n))
        if (isEl(nodes[0], 'h1') && textOf(nodes[0]).trim() === title) nodes.shift()

        const seen = new Map()
        const out = []
        for (let i = 0; i < nodes.length; i++) {
            const node = nodes[i]

            if (isEl(node, 'h1') || isEl(node, 'h2') || isEl(node, 'h3')) {
                const text = textOf(node).trim()
                const base = slugify(text) || 'section'
                const n = (seen.get(base) ?? 0) + 1
                seen.set(base, n)
                const id = n > 1 ? `${base}-${n}` : base
                node.properties.id = id
                if (!isEl(node, 'h3')) toc.push({ id, text })
                out.push(node)
                continue
            }

            const content = figureContent(node)
            if (content) {
                const caption = soleEmphasis(nodes[i + 1])
                if (caption) i++
                if (caption || isEl(node, 'p')) {
                    out.push(el('figure', caption
                        ? [...content, el('figcaption', caption.children)]
                        : content))
                } else {
                    out.push(node)
                }
                continue
            }

            const note = soleEmphasis(node)
            out.push(note ? el('p', note.children, { dataNote: '' }) : node)
        }
        tree.children = out
    }
}
