import { useCallback, useEffect, useRef, useState } from 'react'
import { useLenis } from '@studio-freight/react-lenis'

/* The page in order. `pace` is the tour's speed in viewport heights per second;
   `hold` is how long it rests on arrival. Holds stay under the 5s idle overlay. */
const CHAPTERS = [
    { id: 'hero',        name: 'Portrait',    hint: 'Move across the portrait to see under the glyphs', pace: 0.45, hold: 1.5 },
    { id: 'about',       name: 'Who I am',    hint: 'Engineer, designer, consultant',                   pace: 0.5,  hold: 0 },
    { id: 'process',     name: 'How I work',  hint: 'Four steps. Scroll, or pick one',             pace: 0.45, hold: 0 },
    { id: 'works',       name: 'Works',       hint: 'Pick a name to jump to it',                        pace: 0.36, hold: 0 },
    { id: 'recognition', name: 'Recognition', hint: 'Rows open the source',                             pace: 0.4,  hold: 2.5 },
    { id: 'play',        name: 'Your turn',   hint: 'Draw a circle in one stroke',                      pace: 0.4,  hold: 4.5 },
    { id: 'logs',        name: 'Logs',        hint: 'The three latest articles',                        pace: 0.4,  hold: 2.5 },
    { id: 'contact',     name: 'Contact',     hint: 'Throw the blocks around',                      pace: 0.4,  hold: 0 },
]
/* Same page, different emphasis: the tour glides past chapters a route leaves out */
const ROUTES = [
    { label: 'I’m hiring',            stops: ['hero', 'about', 'process', 'recognition', 'contact'] },
    { label: 'I want something built', stops: ['hero', 'process', 'works', 'contact'] },
    { label: 'Just looking',          stops: CHAPTERS.map(c => c.id) },
]
const GLIDE = 2.4      // viewport heights per second

/* These open straight on their heading, so leave room for the docked site nav */
const UNDER_NAV = new Set(['recognition', 'play', 'logs'])
const topOf = (id) => {
    const el = document.getElementById(id)
    if (!el) return 0
    return Math.round(el.getBoundingClientRect().top + window.scrollY) - (UNDER_NAV.has(id) ? 84 : 0)
}
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Chapter bar with an optional self-playing tour. Any scroll, key or press takes over. */
export default function Guide({ isReady }) {
    const lenis = useLenis()
    const [index, setIndex] = useState(0)
    const [docked, setDocked] = useState(true)
    const [touring, setTouring] = useState(null)       // the route being played
    const [asking, setAsking] = useState(false)
    const indexRef = useRef(0)

    useEffect(() => {
        let raf = 0
        let lastY = window.scrollY
        let tucked = false
        const read = () => {
            raf = 0
            const vh = window.innerHeight
            let i = 0
            CHAPTERS.forEach((c, k) => { if (topOf(c.id) <= window.scrollY + vh * 0.5) i = k })
            indexRef.current = i
            setIndex(i)
            /* step aside while the site nav travels from the bottom edge to the top,
               and once the footer has the stage */
            const y = window.scrollY
            const navTravelling = y > vh * 0.3 && topOf('about') > y + 60
            /* phones: get out of the way while reading on, come back on scroll up */
            if (Math.abs(y - lastY) > 6) {
                tucked = window.innerWidth <= 640 && y > lastY && i > 0
                lastY = y
            }
            setDocked(!tucked && !navTravelling && y < topOf('contact') - vh * 0.35)
        }
        const onScroll = () => { if (!raf) raf = requestAnimationFrame(read) }
        window.addEventListener('scroll', onScroll, { passive: true })
        window.addEventListener('resize', onScroll, { passive: true })
        read()
        return () => {
            cancelAnimationFrame(raf)
            window.removeEventListener('scroll', onScroll)
            window.removeEventListener('resize', onScroll)
        }
    }, [isReady])

    const go = useCallback((i) => {
        const c = CHAPTERS[Math.max(0, Math.min(CHAPTERS.length - 1, i))]
        const y = topOf(c.id)
        if (calm()) window.scrollTo(0, y)
        else if (lenis) lenis.scrollTo(y, { duration: 1.6 })
        else window.scrollTo({ top: y, behavior: 'smooth' })
    }, [lenis])

    /* Left and right arrows turn the page, unless something else wants them */
    useEffect(() => {
        if (!isReady) return
        const onKey = (e) => {
            if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
            if (document.body.classList.contains('menu-open') || e.target.closest?.('input, textarea, select')) return
            if (e.key === 'ArrowRight') go(indexRef.current + 1)
            else if (e.key === 'ArrowLeft') go(indexRef.current - 1)
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [isReady, go])

    useEffect(() => {
        if (!touring) return
        let raf = 0
        let last = performance.now()
        let y = window.scrollY
        let speed = 0
        let holdUntil = 0
        const held = new Set()
        const stop = () => setTouring(null)
        /* Enter on the button itself is handled by its click */
        const onKey = (e) => { if (!e.target.closest?.('.guide-tour')) stop() }
        const onPress = (e) => {
            /* the tour asks for a drawing, so drawing must not end it */
            if (e.target.closest?.('#play')) { if (holdUntil) holdUntil = Infinity; return }
            if (!e.target.closest?.('.guide')) stop()
        }
        const onDrawn = () => { if (holdUntil) holdUntil = performance.now() + 3000 }

        const tick = (now) => {
            raf = requestAnimationFrame(tick)
            const dt = Math.min(0.05, (now - last) / 1000)
            last = now
            const vh = window.innerHeight
            const c = CHAPTERS[indexRef.current]
            const stopHere = touring.stops.includes(c.id)
            if (stopHere && c.hold && !held.has(c.id) && y >= topOf(c.id) - 2) {
                held.add(c.id)
                holdUntil = now + c.hold * 1000
            }
            if (now >= holdUntil) holdUntil = 0
            /* ease in and out of every rest */
            speed += ((holdUntil ? 0 : (stopHere ? c.pace : GLIDE) * vh) - speed) * Math.min(1, dt * 3)
            /* play on through the footer to the very end */
            const end = document.documentElement.scrollHeight - vh
            y = Math.min(end, y + speed * dt)
            if (lenis) lenis.scrollTo(y, { immediate: true })
            else window.scrollTo(0, y)
            if (y >= end - 1) stop()
        }
        raf = requestAnimationFrame(tick)
        window.addEventListener('wheel', stop, { passive: true })
        window.addEventListener('keydown', onKey)
        window.addEventListener('pointerdown', onPress, { passive: true })
        window.addEventListener('circle-drawn', onDrawn)
        return () => {
            cancelAnimationFrame(raf)
            window.removeEventListener('wheel', stop)
            window.removeEventListener('keydown', onKey)
            window.removeEventListener('pointerdown', onPress)
            window.removeEventListener('circle-drawn', onDrawn)
        }
    }, [touring, lenis])

    const startTour = (route) => {
        setAsking(false)
        if (indexRef.current === CHAPTERS.length - 1) {
            if (lenis) lenis.scrollTo(0, { immediate: true })
            else window.scrollTo(0, 0)
            indexRef.current = 0
        }
        setTouring(route)
    }

    /* Scrolling on or pressing Escape puts the question away */
    useEffect(() => {
        if (!asking) return
        const close = (e) => { if (e.type !== 'keydown' || e.key === 'Escape') setAsking(false) }
        window.addEventListener('wheel', close, { passive: true })
        window.addEventListener('keydown', close)
        return () => {
            window.removeEventListener('wheel', close)
            window.removeEventListener('keydown', close)
        }
    }, [asking])

    const c = CHAPTERS[index]
    return (
        <nav
            className={`guide${isReady && (docked || touring || asking) ? '' : ' guide--away'}${index === 0 ? ' guide--hero' : ''}`}
            aria-label="Chapters"
        >
            {asking && (
                <div className="guide-ask" role="group" aria-label="What brings you here?">
                    <p>What brings you here?</p>
                    {ROUTES.map(r => (
                        <button key={r.label} type="button" onClick={() => startTour(r)}>{r.label}</button>
                    ))}
                </div>
            )}
            <button type="button" className="guide-step" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous chapter">‹</button>
            <p className="guide-now">
                <span key={c.id} className="guide-name">{c.name}</span>
                <span className="guide-hint">{c.hint}</span>
            </p>
            <button type="button" className="guide-step" onClick={() => go(index + 1)} disabled={index === CHAPTERS.length - 1} aria-label="Next chapter">›</button>
            <button type="button" className="guide-tour" aria-expanded={asking} onClick={() => (touring ? setTouring(null) : setAsking(a => !a))}>{touring ? 'Stop tour' : 'Take the tour'}</button>
        </nav>
    )
}
