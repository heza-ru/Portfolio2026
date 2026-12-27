/** Build-time only: loaded by scripts/prerender.mjs. Never imported by the client bundles. */
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { BIO, PROCESS, RECOGNITION, ROLE, WORKS } from './data/site'
import { POSTS } from './data/logPosts'
import LatestLogs from './components/LatestLogs'
import Labs from './pages/Labs'
import Logs from './pages/Logs'
import LogArticle from './pages/LogArticle'
import NotFound from './pages/NotFound'
import { loadArticle } from './pages/logArticleSources'

/* The home page is WebGL/GSAP and cannot be server-rendered, so crawlers and no-JS
   visitors get the same copy as plain HTML. React replaces it on mount.
   Keep it to content that <App /> also renders. */
function HomeStatic() {
    return (
        <main className="prerender">
            <h1>Mohammad Haider</h1>
            <p>{ROLE.join(' ')}</p>
            <p>Engineer, Designer, Consultant</p>
            <h2>Who I Am</h2>
            <p>{BIO}</p>
            <h2>Selected Works</h2>
            {WORKS.map(w => (
                <section key={w.id}>
                    <h3><a href={w.link}>{w.title}</a></h3>
                    <p>{w.category} · {w.year}{w.credit && <> · Fork of <a href={w.credit.url}>{w.credit.name}</a></>}</p>
                    <p>{w.description}</p>
                    <p>My part: {w.role}. Result: {w.result}.</p>
                </section>
            ))}
            <h2>Recognition</h2>
            {RECOGNITION.map(r => (
                <section key={r.title}>
                    <h3>{r.link ? <a href={r.link}>{r.title}</a> : r.title}</h3>
                    <p>{r.detail} {r.when}</p>
                </section>
            ))}
            <h2>How I work</h2>
            {PROCESS.map(s => (
                <section key={s.name}>
                    <h3>{s.name}</h3>
                    <p>{s.text}</p>
                </section>
            ))}
            <LatestLogs />
            <nav>
                <a href="/labs/">Labs</a> <a href="/logs/">Logs</a>{' '}
                <a href="https://www.linkedin.com/in/heza/">LinkedIn</a>{' '}
                <a href="https://github.com/heza-ru">GitHub</a>
            </nav>
        </main>
    )
}

const html = app => renderToString(<StrictMode>{app}</StrictMode>)

/** dist-relative HTML file → markup for #root */
export async function renderPages() {
    const published = POSTS.filter(p => p.status === 'published')
    await Promise.all(published.map(p => loadArticle(p.id)))
    return {
        'index.html': html(<HomeStatic />),
        'labs/index.html': html(<Labs />),
        'logs/index.html': html(<Logs />),
        '404.html': html(<NotFound />),
        ...Object.fromEntries(
            published.map(p => [`logs/${p.id}/index.html`, html(<LogArticle postId={p.id} />)]),
        ),
    }
}
