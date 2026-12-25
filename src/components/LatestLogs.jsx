import { POSTS } from '../data/logPosts'
import { formatStoryDate } from '../utils/logFormat'

const LATEST = POSTS.filter(p => p.status === 'published').slice(0, 3)

export default function LatestLogs() {
    return (
        <section id="logs" className="home-logs">
            <h2 className="home-logs-title">Latest Logs</h2>
            <p className="home-logs-lede">
                Writing by Mohammad Haider, Sales Engineer at Whatfix in Bengaluru,
                on AI agents and building for the web.
            </p>
            <ul>
                {LATEST.map(p => (
                    <li key={p.id}>
                        <a href={`/logs/${p.id}/`} className="home-logs-link">
                            <span>{p.title}</span>
                            <time dateTime={p.date}>{formatStoryDate(p.date)}</time>
                        </a>
                    </li>
                ))}
            </ul>
        </section>
    )
}
