import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { imageDimensions } from '../utils/logIndex'
import { getArticleMarkdown, rewriteRelativeMediaPaths } from './logArticleSources'
import { rehypeArticle } from './rehypeArticle'

/** Drop react-markdown's hast node, which must not reach the DOM. */
function dom({ node: _node, ...rest }) {
    return rest
}

/** Section heading that links to itself, so a reader can copy the address of a section. */
function SectionHeading(props) {
    const { node, id, children } = props
    const hasLink = node.children.some(n => n.tagName === 'a')
    return (
        <h2 id={id}>
            {hasLink ? children : <a href={`#${id}`} className="art-anchor">{children}</a>}
        </h2>
    )
}

const components = {
    /* The page header owns the only h1. */
    h1: SectionHeading,
    h2: SectionHeading,
    a: ({ href, children }) => (
        <a href={href} {...(href?.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}>
            {children}
        </a>
    ),
    img: ({ src, alt, title }) => (
        <img
            src={src}
            alt={alt ?? ''}
            title={title}
            {...imageDimensions(src)}
            loading="lazy"
            decoding="async"
        />
    ),
    /* Focusable so that keyboard users can scroll wide content sideways. */
    pre: props => <pre tabIndex={0} {...dom(props)} />,
    table: props => (
        <div className="art-table" role="region" aria-label="Table" tabIndex={0}>
            <table {...dom(props)} />
        </div>
    ),
}

/**
 * Renders an article once and reports the headings it found, so the table of contents
 * cannot disagree with the ids in the body. null when there is no article.md.
 * @returns {{ body: import('react').ReactElement, toc: { id: string, text: string }[] } | null}
 */
export function renderArticle(post) {
    const raw = getArticleMarkdown(post.id)
    if (raw == null) return null
    const toc = []
    /* Markdown is a plain synchronous function without hooks; calling it fills `toc`. */
    const body = Markdown({
        children: rewriteRelativeMediaPaths(raw, post.id),
        remarkPlugins: [remarkGfm],
        rehypePlugins: [[rehypeArticle, { title: post.title, toc }]],
        components,
    })
    return { body, toc }
}
