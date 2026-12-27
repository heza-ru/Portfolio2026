import { useEffect, useRef, useState } from 'react'
import { useLenis } from '@studio-freight/react-lenis'
import { WORKS } from '../data/site'
import { CONTACT, LANDED, farEnough, shove, throwCard } from '../utils/throwCard'

/* Same condition as the pile styles in index.css; otherwise it's a plain list */
const PILE = '(prefers-reduced-motion: no-preference) and (min-height: 480px)'
const LAST = WORKS.length - 1
const STICKY = 0.12        // how far past a boundary, in steps, before the project changes

/* Where each print comes to rest, and the hand that threw it. Fixed, so a print
   always lands in its own place. Offsets are hundredths of the longer screen side. */
const REST = [
    { x: -0.6, y: 0.2,  rot: -3.2, from: 38, spin: -34 },
    { x: 1.1,  y: -0.5, rot: 2.6,  from: 62, spin: 28 },
    { x: -1.2, y: 0.6,  rot: -1.4, from: 30, spin: -40 },
    { x: 0.7,  y: 0.4,  rot: 4.4,  from: 52, spin: 36 },
    { x: -0.3, y: -0.7, rot: -4.6, from: 44, spin: -30 },
    { x: 1.3,  y: 0.1,  rot: 1.2,  from: 68, spin: 32 },
]

function Photo({ work }) {
    const img = {
        src: `/works/${work.image}.avif`,
        srcSet: `/works/${work.image}-800.avif 800w, /works/${work.image}.avif 1600w`,
        sizes: '(min-width: 1024px) 55vw, 92vw',
        loading: 'lazy',
        decoding: 'async',
        draggable: 'false',
    }
    return (
        <>
            <img {...img} alt={`${work.title} screenshot`} />
            {/* the same file as a film negative, faded out as the print develops */}
            <img {...img} alt="" className="works-negative" />
        </>
    )
}

function Item({ work, active, landed }) {
    const external = { target: '_blank', rel: 'noopener noreferrer' }
    const print = (
        <>
            <div className="works-photo"><Photo work={work} /></div>
            <div className="works-caption">
                <span>{work.title}</span>
                <span>{work.year}</span>
            </div>
        </>
    )
    return (
        <li className={`works-item${active ? ' is-active' : ''}${landed ? ' is-landed' : ''}`}>
            <div className="works-spot">
                <div className="works-shadow" aria-hidden="true" />
                {/* The text link below is the accessible one; this is a bigger target for the mouse */}
                <a className="works-print" href={work.link} {...external} tabIndex={-1} data-cursor="Open">{print}</a>
            </div>

            <div className="works-text">
                <h3 className="works-title">{work.title}</h3>
                <div>
                    <p className="works-desc">{work.description}</p>
                    <dl className="works-facts">
                        <div><dt>My part</dt><dd>{work.role}</dd></div>
                        <div><dt>Result</dt><dd>{work.result}</dd></div>
                    </dl>
                    <p className="works-meta">
                        <span className="works-tech">{work.category}, {work.year}{work.credit && '. '}</span>
                        {work.credit && (
                            <>Fork of <a href={work.credit.url} {...external}>{work.credit.name}</a></>
                        )}
                    </p>
                </div>
                <p className="works-links">
                    <a className="works-link" href={work.link} {...external}>{work.linkLabel}</a>
                    {work.log && <a className="works-link" href={`/logs/${work.log}/`}>Read the story</a>}
                </p>
            </div>
        </li>
    )
}

/**
 * A pile of prints. Scrolling only decides which project is up; the throw then
 * plays in its own time, so a print never hangs in mid-air. Going back picks
 * the top one up along the same path.
 */
export default function Works() {
    const trackRef = useRef(null)
    const [active, setActive] = useState(0)
    const [landed, setLanded] = useState(-1)   // the print lying on top right now
    const lenis = useLenis()

    useEffect(() => {
        const track = trackRef.current
        const prints = [...track.querySelectorAll('.works-print')]
        const shadows = [...track.querySelectorAll('.works-shadow')]
        const query = window.matchMedia(PILE)

        const run = () => {
            const time = REST.map(() => 0), rate = REST.map(() => 0)
            let top = -1               // the print that should be on top; -1 = none thrown yet
            let raf = 0, last = 0, unit = 1
            let far = [], reach = []   // per print: where it starts, and half its length along the throw

            const paint = () => {
                prints.forEach((el, i) => {
                    const s = throwCard(time[i], REST[i], far[i], reach[i])
                    /* the next print, landing, knocks this one along */
                    const knock = i < LAST ? shove(time[i + 1]) : 0
                    const push = REST[Math.min(LAST, i + 1)].from * Math.PI / 180
                    const x = (s.x - Math.cos(push) * knock * 0.9) * unit
                    const y = (s.y - Math.sin(push) * knock * 0.9) * unit
                    const rot = s.rot + knock * (i % 2 ? 1.4 : -1.4)
                    const shown = time[i] > 0
                    el.style.visibility = shadows[i].style.visibility = shown ? 'visible' : 'hidden'
                    if (!shown) { el.style.transform = shadows[i].style.transform = ''; return }
                    el.style.transform = `translate(-50%, -50%) perspective(${120 * unit}px) translate(${x}px, ${y}px) rotate3d(${-Math.sin(s.dir)}, ${Math.cos(s.dir)}, 0, ${s.tilt}deg) rotate(${rot}deg) scale(${s.scale})`
                    /* the higher the print, the further its shadow falls and the fainter it is */
                    shadows[i].style.transform = `translate(-50%, -50%) translate(${x + s.z * 0.25 * unit}px, ${y + (0.4 + s.z * 0.45) * unit}px) rotate(${rot}deg) scale(${1 + s.z * 0.006})`
                    shadows[i].style.opacity = 0.85 / (1 + s.z / 9)
                })
            }

            const tick = (now) => {
                const dt = Math.max(0, Math.min(0.034, (now - last) / 1000))
                last = now
                const waiting = time.filter((t, i) => (i <= top ? t < LANDED : t > 0)).length
                let moving = false
                for (let i = 0; i <= LAST; i++) {
                    const up = i <= top
                    const done = up ? time[i] >= LANDED : time[i] <= 0
                    if (done) { rate[i] = 0; continue }
                    moving = true
                    /* one hand: each print leaves shortly after the one before it */
                    const free = up
                        ? i === 0 || time[i - 1] > 0.14
                        : i === LAST || time[i + 1] < LANDED - 0.2
                    /* catching up on several goes quicker; the one you asked for takes its time */
                    const want = !free ? 0 : up
                        ? (waiting > 1 && i !== top ? 2.2 : 1)
                        : (waiting > 1 ? -2.6 : -1.5)
                    /* exact, so it plays the same at any refresh rate */
                    const e = Math.exp(-dt / 0.05)
                    time[i] = Math.min(LANDED, Math.max(0, time[i] + want * dt + (rate[i] - want) * 0.05 * (1 - e)))
                    rate[i] = want + (rate[i] - want) * e
                }
                /* a print counts once it touches down, and until it is well off the pile;
                   the ones only passing through don't */
                let down = LAST
                while (down >= 0 && time[down] < (down > top ? 0.3 : CONTACT)) down--
                setLanded(was => (down === top || down === was ? down : -1))
                paint()
                raf = moving ? requestAnimationFrame(tick) : 0
            }
            const wake = () => {
                if (raf) return
                last = performance.now()
                raf = requestAnimationFrame(tick)
            }

            const read = () => {
                const box = track.getBoundingClientRect()
                const vh = window.innerHeight
                let next = top
                /* the first print is thrown as the stage arrives */
                if (box.top > vh * 0.9) next = -1
                else if (box.top > vh * 0.35) next = Math.min(top, 0)
                else {
                    const at = Math.min(LAST + 0.99, Math.max(0, -box.top / (box.height - vh) * WORKS.length))
                    if (top < 0 || at < top - STICKY || at > top + 1 + STICKY) next = Math.floor(at)
                }
                if (next === top) return
                top = next
                setActive(Math.max(0, top))
                wake()
            }
            const measure = () => {
                unit = Math.max(window.innerWidth, window.innerHeight) / 100
                const stage = track.firstElementChild.getBoundingClientRect()
                prints.forEach((el, i) => {
                    const spot = el.parentElement.getBoundingClientRect()
                    const dir = REST[i].from * Math.PI / 180
                    const half = { x: el.offsetWidth / 2 / unit, y: el.offsetHeight / 2 / unit }
                    far[i] = farEnough(REST[i], {
                        x: (window.innerWidth - spot.left - spot.width / 2) / unit,
                        y: (window.innerHeight - (spot.top - stage.top) - spot.height / 2) / unit,
                    }, half)
                    reach[i] = Math.min(half.x / Math.cos(dir), half.y / Math.sin(dir))
                })
                paint()
                read()
            }

            /* decode ahead of time, so no throw waits for its picture */
            const near = new IntersectionObserver(([e]) => {
                if (!e.isIntersecting) return
                near.disconnect()
                track.querySelectorAll('img').forEach(img => { img.loading = 'eager'; img.decode().catch(() => {}) })
            }, { rootMargin: '100% 0px' })
            near.observe(track)
            window.addEventListener('scroll', read, { passive: true })
            window.addEventListener('resize', measure)
            measure()
            return () => {
                cancelAnimationFrame(raf)
                near.disconnect()
                window.removeEventListener('scroll', read)
                window.removeEventListener('resize', measure)
                ;[...prints, ...shadows].forEach(el => el.removeAttribute('style'))
            }
        }

        let stop = null
        const apply = () => { stop?.(); stop = query.matches ? run() : null }
        apply()
        query.addEventListener('change', apply)
        return () => { query.removeEventListener('change', apply); stop?.() }
    }, [])

    const goTo = (i) => {
        const track = trackRef.current
        const room = track.offsetHeight - window.innerHeight
        const y = track.getBoundingClientRect().top + window.scrollY + room * (i + 0.5) / WORKS.length
        /* the stage is stuck in place, so this move can't be seen */
        if (lenis) lenis.scrollTo(y, { immediate: true, force: true })
        else window.scrollTo(0, y)
    }

    return (
        <div id="works" className="works-section">
            <h2 className="works-header">
                <span>Selected</span>{' '}
                <span>Works</span>
            </h2>

            <div ref={trackRef} className="works-track" style={{ '--count': WORKS.length }}>
                <div className="works-stage">
                    <nav className="works-index" aria-label="Projects">
                        {WORKS.map((work, i) => (
                            <button key={work.id} type="button" aria-current={i === active} onClick={() => goTo(i)}>
                                {work.title}
                            </button>
                        ))}
                    </nav>
                    <ul className="works-list">
                        {WORKS.map((work, i) => <Item key={work.id} work={work} active={i === active} landed={i === landed} />)}
                    </ul>
                </div>
            </div>

            <a href="https://github.com/heza-ru" target="_blank" rel="noopener noreferrer" className="works-link works-more">
                See all projects on GitHub
            </a>
        </div>
    )
}
