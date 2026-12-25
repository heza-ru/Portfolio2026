import { shortExcerpt, formatStoryDate } from '../utils/logFormat'
import { heroImage, slugify } from '../utils/logIndex'

export function LogsNav() {
    return (
        <nav className="sp-nav" aria-label="Site">
            <a href="/" className="sp-nav-back">← haider.digital</a>
            <div className="sp-nav-right">
                <a href="/labs/" className="sp-nav-link">Labs</a>
                <a href="/logs/" className="sp-nav-link sp-nav-link--on">Logs</a>
            </div>
        </nav>
    )
}

export function LogsFooter() {
    return (
        <footer className="sp-footer">
            <span>© 2026 Mohammad Haider</span>
            <div className="sp-footer-links">
                <a href="/">Portfolio</a>
                <a href="/labs/">Labs</a>
                <a href="/logs/feed.xml">RSS</a>
                <a href="https://github.com/heza-ru" target="_blank" rel="noopener noreferrer">GitHub</a>
                <a href="https://www.linkedin.com/in/heza/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
            </div>
        </footer>
    )
}

export function StoryMeta({ post }) {
    return (
        <p className="logs-meta">
            {post.section && (
                <a href={`/logs/#${slugify(post.section)}`} className="logs-meta__section">{post.section}</a>
            )}
            <time dateTime={post.date}>{formatStoryDate(post.date)}</time>
            <span>{post.readTime} read</span>
        </p>
    )
}

/** Decorative copy of the hero: the headline next to it already carries the link. */
export function StoryImage({ post, sizes, eager = false }) {
    return (
        <a href={`/logs/${post.id}/`} className="logs-image" tabIndex={-1} aria-hidden="true">
            <img
                {...heroImage(post, sizes)}
                alt=""
                loading={eager ? 'eager' : 'lazy'}
                fetchpriority={eager ? 'high' : undefined}
                decoding="async"
            />
        </a>
    )
}

/** Compact list entry: the archive on /logs/ and the related articles under a story. */
export function StoryRow({ post }) {
    return (
        <article className="logs-row">
            <div>
                <h3 className="logs-row__title"><a href={`/logs/${post.id}/`}>{post.title}</a></h3>
                <p className="logs-row__deck">{shortExcerpt(post.excerpt)}</p>
                <StoryMeta post={post} />
            </div>
            {post.image && <StoryImage post={post} sizes="(max-width: 600px) 104px, 176px" />}
        </article>
    )
}
