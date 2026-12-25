import { useEffect, useMemo, useState } from 'react'
import { formatStoryDate } from '../utils/logFormat'
import { PUBLISHED, adjacentPosts, getTopic, heroImage, relatedPosts, slugify } from '../utils/logIndex'
import { renderArticle } from './logArticleContent'
import { LogsFooter, LogsNav, StoryRow } from './logsShared'
import './subpage.css'
import './logs-publication.css'
import './log-article.css'

const AUTHOR = 'Mohammad Haider'
const MIN_TOC_ITEMS = 3

/** id of the last section heading above the upper third of the screen; null before the first. */
function useCurrentSection(toc) {
    const [current, setCurrent] = useState(null)
    useEffect(() => {
        const headings = toc.map(({ id }) => document.getElementById(id)).filter(Boolean)
        let frame = 0
        const update = () => {
            frame = 0
            const line = window.innerHeight / 3
            setCurrent(headings.findLast(h => h.getBoundingClientRect().top < line)?.id ?? null)
        }
        const onScroll = () => { frame ||= requestAnimationFrame(update) }
        update()
        window.addEventListener('scroll', onScroll, { passive: true })
        window.addEventListener('resize', onScroll)
        return () => {
            cancelAnimationFrame(frame)
            window.removeEventListener('scroll', onScroll)
            window.removeEventListener('resize', onScroll)
        }
    }, [toc])
    return current
}

function TocLinks({ toc, current }) {
    return (
        <ol>
            {toc.map(({ id, text }) => (
                <li key={id}>
                    <a href={`#${id}`} aria-current={id === current ? 'true' : undefined}>{text}</a>
                </li>
            ))}
        </ol>
    )
}

/* Rendered twice because a closed <details> cannot be forced open with CSS in every browser.
   The breakpoint hides one of them from everyone, screen readers included. */
function Contents({ toc }) {
    const current = useCurrentSection(toc)
    return (
        <>
            <nav className="art-toc" aria-label="On this page">
                <p className="art-toc__label">On this page</p>
                <TocLinks toc={toc} current={current} />
            </nav>
            <details className="art-toc-fold">
                <summary>On this page</summary>
                <nav aria-label="On this page"><TocLinks toc={toc} /></nav>
            </details>
        </>
    )
}

function ArticleHeader({ post }) {
    const updated = post.lastmod && post.lastmod > post.date
    return (
        <header className={post.image ? 'art-head' : 'art-head art-head--type'}>
            <div className="sp-wrap art-grid">
                <div className="art-head__text">
                    <h1 className="art-head__title">{post.title}</h1>
                    <p className="art-head__deck">{post.excerpt}</p>
                </div>
                <dl className="art-facts">
                    <div><dt>By</dt><dd>{AUTHOR}</dd></div>
                    <div>
                        <dt>Published</dt>
                        <dd><time dateTime={post.date}>{formatStoryDate(post.date)}</time></dd>
                    </div>
                    {updated && (
                        <div>
                            <dt>Updated</dt>
                            <dd><time dateTime={post.lastmod}>{formatStoryDate(post.lastmod)}</time></dd>
                        </div>
                    )}
                    <div><dt>Reading time</dt><dd>{post.readTime}</dd></div>
                    {post.section && (
                        <div>
                            <dt>Topic</dt>
                            <dd><a href={`/logs/#${slugify(post.section)}`}>{post.section}</a></dd>
                        </div>
                    )}
                </dl>
            </div>
        </header>
    )
}

/** Tags link to the filtered listing when another article shares them. */
function Tags({ tags }) {
    return (
        <p className="art-tags">
            <span>Tagged</span>{' '}
            {tags.map((tag, i) => (
                <span key={tag}>
                    {getTopic(slugify(tag)) ? <a href={`/logs/#${slugify(tag)}`}>{tag}</a> : tag}
                    {i < tags.length - 1 && ', '}
                </span>
            ))}
        </p>
    )
}

function ReadNext({ post }) {
    const related = relatedPosts(post)
    const { newer, older } = adjacentPosts(post)
    return (
        <aside className="sp-wrap art-next" aria-label="More articles">
            {related.length > 0 && (
                <section className="logs-month">
                    <h2 className="logs-month__name">Related</h2>
                    <div>{related.map(p => <StoryRow key={p.id} post={p} />)}</div>
                </section>
            )}
            <nav className="art-pager" aria-label="Previous and next article">
                {older && (
                    <a href={`/logs/${older.id}/`} rel="prev">
                        <span>Previous</span>
                        <strong>{older.title}</strong>
                    </a>
                )}
                {newer && (
                    <a href={`/logs/${newer.id}/`} rel="next" className="art-pager__next">
                        <span>Next</span>
                        <strong>{newer.title}</strong>
                    </a>
                )}
            </nav>
        </aside>
    )
}

function Unavailable() {
    return (
        <div className="logs-page">
            <LogsNav />
            <div className="sp-wrap">
                <main className="logs-masthead">
                    <h1 className="logs-masthead__title logs-masthead__title--small">Article unavailable</h1>
                    <p className="logs-masthead__lede">
                        This story is not published yet, or the link is wrong.{' '}
                        <a href="/logs/">See all articles</a>
                    </p>
                </main>
                <LogsFooter />
            </div>
        </div>
    )
}

function Article({ post }) {
    const article = useMemo(() => renderArticle(post), [post])
    const toc = article?.toc ?? []
    const hasToc = toc.length >= MIN_TOC_ITEMS

    return (
        <div className="logs-page art-page">
            <LogsNav />
            <div className="art-progress" aria-hidden="true" />

            <main>
                <article>
                    <ArticleHeader post={post} />

                    {post.image && (
                        <div className="sp-wrap art-hero">
                            <img
                                {...heroImage(post, '(max-width: 1240px) 100vw, 1184px')}
                                alt={post.imageAlt ?? ''}
                                loading="eager"
                                fetchpriority="high"
                                decoding="async"
                            />
                        </div>
                    )}

                    <div className="sp-wrap art-grid art-body">
                        {hasToc && <Contents toc={toc} />}
                        <div className="art-prose">
                            {article?.body ?? <p>Full story coming soon.</p>}
                            <Tags tags={post.tags} />
                        </div>
                    </div>
                </article>
            </main>

            <ReadNext post={post} />
            <div className="sp-wrap"><LogsFooter /></div>
        </div>
    )
}

export default function LogArticle({ postId }) {
    const post = PUBLISHED.find(p => p.id === postId)
    return post ? <Article post={post} /> : <Unavailable />
}
