import { useEffect, useRef, useSyncExternalStore } from 'react'
import { shortExcerpt } from '../utils/logFormat'
import { PUBLISHED, SECTIONS, getTopic, groupByMonth } from '../utils/logIndex'
import { LogsFooter, LogsNav, StoryImage, StoryMeta, StoryRow } from './logsShared'
import './subpage.css'
import './logs-publication.css'

const LEAD = PUBLISHED[0]
const SECONDARY = PUBLISHED.slice(1, 4)
const REST = PUBLISHED.slice(4)

/* The topic lives in the URL (/logs/#ai): links can point at it and Back undoes it.
   The server snapshot is empty, so the prerendered page is always the full one. */
function subscribe(onChange) {
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
}
const useHash = () => useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => '')

function TopicFilter({ topic }) {
    const items = [{ slug: 'all', label: 'All', count: PUBLISHED.length }, ...SECTIONS]
    /* A tag opened from an article joins the row while it is active. */
    if (topic && !SECTIONS.some(s => s.slug === topic.slug)) items.push(topic)
    const current = topic?.slug ?? 'all'

    /* Picking a topic from far down the list replaces the list: bring its top into view. */
    const nav = useRef(null)
    const previous = useRef(current)
    useEffect(() => {
        if (previous.current !== current) nav.current?.scrollIntoView({ block: 'nearest' })
        previous.current = current
    }, [current])

    if (items.length < 2) return null
    return (
        <nav className="logs-filter" aria-label="Topics" ref={nav}>
            <ul>
                {items.map(({ slug, label, count }) => (
                    <li key={slug}>
                        <a href={`#${slug}`} aria-current={slug === current ? 'true' : undefined}>
                            {label} <span className="logs-filter__count">{count}</span>
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    )
}

/* With an image: picture, then headline. Without one the headline is the cover, set large on a
   plate. Adding `image` to the post is all it takes to switch. */
function LeadStory({ post }) {
    return (
        <article className={post.image ? 'logs-lead' : 'logs-lead logs-lead--type'}>
            {post.image && <StoryImage post={post} sizes="(max-width: 800px) 100vw, 660px" eager />}
            <div className="logs-lead__text">
                <h2 className="logs-lead__title"><a href={`/logs/${post.id}/`}>{post.title}</a></h2>
                <p className="logs-lead__deck">{post.excerpt}</p>
                <StoryMeta post={post} />
            </div>
        </article>
    )
}

function StoryCard({ post }) {
    const title = <h2 className="logs-card__title"><a href={`/logs/${post.id}/`}>{post.title}</a></h2>
    return (
        <article className="logs-card">
            {post.image
                ? <><StoryImage post={post} sizes="(max-width: 600px) 100vw, 400px" />{title}</>
                : <div className="logs-card__plate">{title}</div>}
            <p className="logs-card__deck">{shortExcerpt(post.excerpt)}</p>
            <StoryMeta post={post} />
        </article>
    )
}

function Archive({ posts }) {
    return groupByMonth(posts).map(({ month, posts: inMonth }) => (
        <section key={month} className="logs-month">
            <h2 className="logs-month__name">{month}</h2>
            <div>{inMonth.map(p => <StoryRow key={p.id} post={p} />)}</div>
        </section>
    ))
}

export default function Logs() {
    const topic = getTopic(useHash())

    return (
        <div className="logs-page">
            <LogsNav />
            <div className="sp-wrap">
                <header className="logs-masthead">
                    <h1 className="logs-masthead__title">Logs</h1>
                    <p className="logs-masthead__lede">
                        Notes on building, breaking, and making things. Technical
                        post-mortems, process write-ups, and the occasional opinion.
                    </p>
                </header>

                <TopicFilter topic={topic} />
                <p className="logs-sr" role="status">
                    {topic ? `Showing ${topic.count} articles: ${topic.label}` : ''}
                </p>

                <main>
                    {topic ? <Archive posts={topic.posts} /> : (
                        <>
                            {LEAD && <LeadStory post={LEAD} />}
                            {SECONDARY.length > 0 && (
                                <div className="logs-cards">
                                    {SECONDARY.map(p => <StoryCard key={p.id} post={p} />)}
                                </div>
                            )}
                            <Archive posts={REST} />
                        </>
                    )}
                </main>

                <LogsFooter />
            </div>
        </div>
    )
}
