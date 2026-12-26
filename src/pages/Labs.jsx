import { WORKS } from '../data/site'
import './subpage.css'

function ProjectCard({ project }) {
    return (
        <li className="sp-item">
            <div className="sp-item-meta">
                <span>{project.year}</span>
            </div>

            <h2 className="sp-item-title">{project.title}</h2>
            <p className="sp-item-cat">{project.category}</p>
            <p className="sp-item-desc">{project.description}</p>

            {project.credit && (
                <p className="sp-item-desc">
                    Fork of <a href={project.credit.url} target="_blank" rel="noopener noreferrer" className="underline">{project.credit.name}</a>
                </p>
            )}

            {project.comingSoon ? (
                <span className="sp-item-soon">Coming soon</span>
            ) : (
                <a
                    href={project.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="sp-item-cta"
                >
                    {project.linkLabel} ↗
                </a>
            )}
        </li>
    )
}

export default function Labs() {
    return (
        <>
            <nav className="sp-nav">
                <a href="/" className="sp-nav-back">← haider.digital</a>
                <div className="sp-nav-right">
                    <a href="/labs/" className="sp-nav-link sp-nav-link--on">Labs</a>
                    <a href="/logs/" className="sp-nav-link">Logs</a>
                </div>
            </nav>

            <div className="sp-wrap">
                <header className="sp-hero">
                    <p className="sp-hero-eyebrow">Mohammad Haider · Selected Work</p>
                    <h1 className="sp-hero-title">Labs.</h1>
                    <p className="sp-hero-sub">
                        Experiments, tools, and open-source work — things built out of
                        curiosity, necessity, or the sheer pleasure of making something real.
                    </p>
                </header>

                <main>
                    <ul className="sp-list">
                        {WORKS.map(p => <ProjectCard key={p.id} project={p} />)}
                    </ul>
                </main>

                <footer className="sp-footer">
                    <span>© 2026 Mohammad Haider</span>
                    <div className="sp-footer-links">
                        <a href="/">Portfolio</a>
                        <a href="/logs/">Logs</a>
                        <a href="https://github.com/heza-ru" target="_blank" rel="noopener noreferrer">GitHub</a>
                        <a href="https://www.linkedin.com/in/heza/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
                    </div>
                </footer>
            </div>
        </>
    )
}
