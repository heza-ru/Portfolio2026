import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { useLenis } from '@studio-freight/react-lenis'
import MorphText from '../../expression/MorphText'
import { Spring, calm } from '../../expression/spring'
import { createAttention, pickLine, placeBar } from '../../utils/attention'
import { RAMP } from '../../utils/glyphs'
import EmailButton from '../EmailButton'
import { topOf } from '../tour/places'
import { SECTIONS, offerFor } from './sections'
import './block.css'

const loadTour = () => import('../tour/Tour')
const Tour = lazy(loadTour)

const LINKS = [
    { label: 'Labs', href: '/labs/' },
    { label: 'Logs', href: '/logs/' },
    { label: 'GitHub', href: 'https://github.com/heza-ru' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/heza/' },
]

/* What the block should not sit on, and how much that would matter */
const THINGS = [['a, button', 3], ['h1, h2, h3, p, time', 2], ['.works-spot, .play-form', 0.5]]

/* Steps can only be walked while their stage is pinned. With reduced motion, or
   on a very short screen, the section is a plain list instead. */
const isPinned = (s) => getComputedStyle(document.querySelector(s.stage)).position === 'sticky'

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

/**
 * The site's navigation: one block that knows what you are looking at.
 *
 * It names the section, says one line about it, steps through whatever is
 * inside, offers the one useful thing there, and opens into the full menu.
 * The choices are made in utils/attention.js; this file feeds it what the
 * visitor does and moves the block on springs.
 */
export default function Block({ isReady, isMuted, toggleMute }) {
    const lenis = useLenis()
    const [view, setView] = useState({ at: 0, part: 0, parts: 0, line: SECTIONS[0].lines[0].text })
    const [small, setSmall] = useState(false)
    const [open, setOpen] = useState(false)
    const [peek, setPeek] = useState(null)          // name of where an arrow leads
    const [paid, setPaid] = useState(false)          // the claim just went through
    const [aside, setAside] = useState(null)        // what I am saying, when it is written nowhere else
    const [tour, setTour] = useState(null)
    const boxRef = useRef(null), rowRef = useRef(null), menuRef = useRef(null), eyeRef = useRef(null)
    const live = useRef({})
    live.current = { ...live.current, open, small, view }

    useEffect(() => {
        if (!isReady) return
        const box = boxRef.current, row = rowRef.current, menu = menuRef.current, eye = eyeRef.current
        const pupil = eye.firstChild
        const still = calm()
        const attention = createAttention(SECTIONS.length)
        const nodes = SECTIONS.map(s => document.getElementById(s.id))

        /* where it stands: 0 left, 0.5 middle, 1 right */
        const side = new Spring(0.5, 1.9, 0.22), w = new Spring(60, 3.2, 0.26), h = new Spring(60, 2.8, 0.2)
        const rise = new Spring(140, 2.2, 0.25)
        const pullX = new Spring(0, 3.4, 0.35), pullY = new Spring(0, 3.4, 0.35)
        const lean = new Spring(0, 3, 0.45), swell = new Spring(0, 3.6, 0.35)
        const lookX = new Spring(0, 4, 0.35), lookY = new Spring(0, 4, 0.35)
        const all = [side, w, h, rise, pullX, pullY, lean, swell, lookX, lookY]
        rise.to = 0

        const pointer = { x: -1e4, y: -1e4, at: -1e9, mouse: false }
        let raf = 0, last = 0, awake = 0, lastY = window.scrollY, speed = 0
        let arrived = 0, busy = -1e9, line = null, settled = true, placedFor = ''
        let blinkTimer = 0, gone = false

        const wake = () => {
            awake = performance.now()
            if (!raf && !gone) { last = awake; raf = requestAnimationFrame(tick) }
        }

        /* ── Placement: look at what is under each spot, take the clearest ── */
        const place = (at) => {
            const vw = window.innerWidth, vh = window.innerHeight
            const phone = vw < 768
            const full = Math.min(row.scrollWidth, vw - 24), m = phone ? 12 : 24
            const y = vh - m - 60
            const spots = phone
                ? [{ x: (vw - full) / 2, y, w: full, h: 60, bias: 0, side: 0.5, small: false }, { x: vw - m - 60, y, w: 60, h: 60, bias: 0.5, side: 1, small: true }]
                : [0.5, 0, 1].map((s, i) => ({ x: m + (vw - m * 2 - full) * s, y, w: full, h: 60, bias: i ? 0.06 : 0, side: s, small: false }))
            const things = []
            const from = nodes[at], stop = nodes[at + 1]?.getBoundingClientRect().top ?? Infinity
            for (const [query, weight] of THINGS) {
                for (const el of document.querySelectorAll(query)) {
                    if (box.contains(el)) continue
                    const r = el.getBoundingClientRect()
                    if (!r.width || r.bottom < y - 12 || r.top > vh) continue
                    if (el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) === false) continue
                    things.push({ left: r.left, right: r.right, top: r.top, bottom: Math.min(r.bottom, stop), weight })
                }
            }
            if (!from) return
            const now = spots.findIndex(s => s.side === side.to && s.small === Boolean(live.current.small))
            const best = spots[placeBar(spots, things, now)]
            side.to = best.side
            setSmall(best.small)
        }

        const tick = (now) => {
            raf = 0
            const dt = clamp((now - last) / 1000, 0.001, 0.05)
            last = now
            const { open, small } = live.current
            const vw = window.innerWidth, vh = window.innerHeight

            /* ── What is being looked at ── */
            const y = window.scrollY
            speed += ((y - lastY) / dt - speed) * (1 - Math.exp(-dt / 0.06))
            lastY = y
            const edges = nodes.map(n => n?.getBoundingClientRect().top ?? 1e6)
            edges[0] = Math.min(edges[0], -1)
            edges.push(document.documentElement.scrollHeight - y + 1)
            const moving = Math.abs(speed) > 30
            const over = pointer.mouse && now - pointer.at < 4000 ? edges.findLastIndex(e => e <= pointer.y) : -1
            const was = live.current.at ?? 0
            const look = attention.step(dt, { edges, height: vh, speed, pointer: Math.min(over, SECTIONS.length - 1) })
            live.current.at = look.at
            if (look.at !== was) { arrived = now; busy = -1e9; lean.v += Math.sign(look.at - was) * 260; swell.v += 5 }

            /* ── What to say about it ── */
            const section = SECTIONS[look.at]
            const rect = live.current.rect
            const far = rect ? Math.hypot(Math.max(rect.left - pointer.x, 0, pointer.x - rect.right), Math.max(rect.top - pointer.y, 0, pointer.y - rect.bottom)) : 1e4
            const near = pointer.mouse ? Math.exp(-((far / 110) ** 2)) : 0
            const query = [
                1 - Math.exp(-Math.abs(speed) / 700),
                1 - Math.exp(-Math.max(0, now - arrived - 1200) / 4000),
                near,
                Math.exp(-(now - busy) / 9000),
            ]
            line = pickLine(query, section.lines, section.lines.includes(line) ? line : null)
            let part = 0, parts = 0
            if (section.part && isPinned(section)) {
                const items = [...nodes[look.at].querySelectorAll(section.part)]
                parts = items.length
                part = Math.max(0, items.findIndex(i => i.classList.contains('is-active')))
            }
            const text = typeof line.text === 'function' ? line.text(part, parts) : line.text
            const v = live.current.view
            if (v.at !== look.at || v.part !== part || v.parts !== parts || v.line !== text) {
                if (v.at === look.at && v.part !== part) { swell.v += 4; lookY.v -= 160 }        // a print landed, a step changed
                setView({ at: look.at, part, parts, line: text })
            }

            /* ── Where to stand, once things hold still ── */
            const key = `${look.at}.${part}.${vw}.${vh}`
            if (moving) settled = false
            else if ((!settled || key !== placedFor) && !open && near < 0.3 && now - arrived > 250) {
                settled = true
                placedFor = key
                place(look.at)
            }

            /* ── Move ── */
            const tight = !open && (small || (Math.abs(speed) > vh * 1.6 && near < 0.3))
            box.toggleAttribute('data-tight', tight)
            const m = vw < 768 ? 12 : 24
            const wide = open ? Math.min(menu.offsetWidth, vw - m * 2) : tight ? 60 : Math.min(row.scrollWidth, vw - m * 2)
            w.to = wide
            h.to = open ? Math.min(menu.scrollHeight + 60, vh - m * 2) : 60
            const cx = rect ? rect.left + rect.width / 2 : 0, cy = rect ? rect.top + rect.height / 2 : 0
            pullX.to = open ? 0 : clamp((pointer.x - cx) * 0.05, -9, 9) * near
            pullY.to = open ? 0 : clamp((pointer.y - cy) * 0.12, -7, 7) * near
            lean.to = clamp(speed / vh * 1.1, -5, 5)
            swell.to = open ? 0 : near * 0.35
            const er = eye.getBoundingClientRect()
            const dx = pointer.x - er.left - 30, dy = pointer.y - er.top - 30, d = Math.hypot(dx, dy) || 1
            const fresh = now - pointer.at < 6000
            const reach = fresh ? Math.min(10, d / 22) : 0
            lookX.to = fresh ? dx / d * reach : 0
            lookY.to = fresh ? dy / d * reach : clamp(speed / vh * 5, -10, 10)
            let busySprings = false
            for (const s of all) {
                if (still) { s.set(s.to); continue }
                s.step(dt)
                if (Math.abs(s.v) > 0.6 || Math.abs(s.x - s.to) > 0.05) busySprings = true
            }
            const W = Math.max(56, w.x), H = Math.max(56, h.x)
            const left = m + (vw - m * 2 - W) * side.x
            box.style.width = `${W}px`
            box.style.height = `${H}px`
            box.style.transform = `translate(${left + pullX.x}px, ${rise.x + pullY.x}px) skewX(${clamp(-lean.x * 0.6, -4, 4)}deg) scale(${1 + swell.x * 0.05}, ${1 + swell.x * 0.05 + Math.abs(lean.x) * 0.012})`
            live.current.rect = { left, right: left + W, top: vh - m - H, bottom: vh - m, width: W, height: H }
            pupil.style.translate = `${lookX.x}px ${lookY.x}px`
            box.style.setProperty('--gone', clamp(y / Math.max(1, document.documentElement.scrollHeight - vh), 0, 1))
            /* between two sections it is unsure, and shows it */
            box.style.setProperty('--sure', 1 - look.doubt * 0.9)

            const waiting = query[1] < 0.8 || now - busy < 12000
            if (busySprings || moving || now - awake < (waiting ? 9000 : 700)) raf = requestAnimationFrame(tick)
        }

        const onPointer = (e) => {
            pointer.x = e.clientX
            pointer.y = e.clientY
            pointer.at = performance.now()
            pointer.mouse = e.pointerType !== 'touch'
            wake()
        }
        const onDown = (e) => {
            onPointer(e)
            swell.v -= 7
            if (box.contains(e.target)) return
            if (live.current.open) setOpen(false)
            const top = e.clientY
            const at = nodes.findLastIndex(n => n && n.getBoundingClientRect().top <= top)
            attention.press(at)
            if (at === live.current.at && e.target.closest?.('.play-form, .ft-block')) busy = performance.now()
        }
        /* the tour's hand moves the cursor with plain mouse events */
        const onHand = (e) => { if (!e.isTrusted) onPointer(e) }
        let paidTimer = 0
        const onPaid = () => {
            setPaid(true)
            swell.v += 9
            wake()
            clearTimeout(paidTimer)
            paidTimer = setTimeout(() => setPaid(false), 4000)
        }
        const blink = () => {
            blinkTimer = setTimeout(blink, 2200 + Math.random() * 3600)
            if (document.hidden) return
            eye.classList.add('is-shut')
            setTimeout(() => eye.classList.remove('is-shut'), 110)
        }
        if (!still) blink()

        const sized = new ResizeObserver(wake)
        sized.observe(row)
        sized.observe(menu)
        window.addEventListener('scroll', wake, { passive: true })
        window.addEventListener('resize', wake, { passive: true })
        window.addEventListener('pointermove', onPointer, { passive: true })
        window.addEventListener('mousemove', onHand, { passive: true })
        window.addEventListener('pointerdown', onDown, { passive: true })
        window.addEventListener('claim-done', onPaid)
        live.current.wake = wake
        live.current.seen = attention.seen
        box.setAttribute('data-in', '')
        wake()
        return () => {
            gone = true
            cancelAnimationFrame(raf)
            clearTimeout(blinkTimer)
            clearTimeout(paidTimer)
            sized.disconnect()
            window.removeEventListener('scroll', wake)
            window.removeEventListener('resize', wake)
            window.removeEventListener('pointermove', onPointer)
            window.removeEventListener('mousemove', onHand)
            window.removeEventListener('pointerdown', onDown)
            window.removeEventListener('claim-done', onPaid)
        }
    }, [isReady])

    useEffect(() => { live.current.wake?.() }, [open, small, view, peek, aside])

    useEffect(() => {
        const onAside = (e) => setAside(e.detail)
        window.addEventListener('aside', onAside)
        return () => window.removeEventListener('aside', onAside)
    }, [])

    const go = useCallback((i) => {
        const y = topOf(SECTIONS[clamp(i, 0, SECTIONS.length - 1)].id)
        if (calm()) window.scrollTo(0, y)
        else if (lenis) lenis.scrollTo(y, { duration: 1.6 })
        else window.scrollTo({ top: y, behavior: 'smooth' })
    }, [lenis])

    /* The arrows step through what is inside a section first, then move on */
    const { at, part, parts } = view
    const target = (d) => {
        if (parts && part + d >= 0 && part + d < parts) {
            const button = document.querySelectorAll(SECTIONS[at].parts)[part + d]
            if (button) return { name: button.textContent, run: () => button.click() }
        }
        const next = SECTIONS[at + d]
        return next && { name: next.name, run: () => go(at + d) }
    }
    const step = (d) => { setPeek(null); target(d)?.run() }
    const stepRef = useRef(step)
    stepRef.current = step

    useEffect(() => {
        if (!isReady) return
        const onKey = (e) => {
            if (e.key === 'Escape' && live.current.open) {
                setOpen(false)
                eyeRef.current.focus({ preventScroll: true })
                return
            }
            if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || live.current.open) return
            if (e.target.closest?.('input, textarea, select')) return
            if (e.key === 'ArrowRight') stepRef.current(1)
            else if (e.key === 'ArrowLeft') stepRef.current(-1)
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [isReady])

    useEffect(() => {
        if (open) menuRef.current.querySelector('[aria-current]')?.focus({ preventScroll: true })
    }, [open])

    /* fetch the tour once the page has settled, so pressing the button is instant
       (and its first sound still counts as part of the tap) */
    useEffect(() => {
        if (!isReady) return
        const t = setTimeout(() => loadTour().catch(() => {}), 1500)
        return () => clearTimeout(t)
    }, [isReady])

    const startTour = (e) => {
        const r = e.currentTarget.getBoundingClientRect()
        setOpen(false)
        setTour({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
    }
    const endTour = useCallback(() => {
        setTour(null)
        requestAnimationFrame(() => eyeRef.current?.focus({ preventScroll: true }))
    }, [])

    const section = SECTIONS[at]
    const offer = offerFor(section.id, parts ? part : null)
    const partName = parts ? document.querySelectorAll(section.parts)[part]?.textContent : null
    const name = peek ?? (paid && section.id === 'play' ? 'Paid back' : partName ?? section.name)
    const arrow = (d, sign, label) => {
        const t = target(d)
        return (
            <button
                type="button"
                className={`block-step${d < 0 ? ' block-back' : ''}`}
                disabled={!t}
                aria-label={t ? `${label}: ${t.name}` : label}
                onClick={() => step(d)}
                onPointerEnter={(e) => { if (e.pointerType === 'mouse' && t) setPeek(t.name) }}
                onPointerLeave={() => setPeek(null)}
            >{sign}</button>
        )
    }
    const seen = live.current.seen
    const most = seen ? Math.max(4, ...seen) : 4

    return (
        <>
            <nav ref={boxRef} className={`block${open ? ' is-open' : ''}`} aria-label="Site">
                <div ref={menuRef} id="block-menu" className="block-menu" inert={open ? undefined : ''}>
                    <ul>
                        {SECTIONS.map((s, i) => (
                            <li key={s.id}>
                                <button type="button" aria-current={i === at ? 'true' : undefined} onClick={() => { setOpen(false); go(i) }}>
                                    <span>{s.name}</span>
                                    {/* how long this one has been looked at, on the site's own scale */}
                                    <span className="block-seen" aria-hidden="true">
                                        {open && seen ? RAMP[Math.round(Math.sqrt(seen[i] / most) * (RAMP.length - 1))].repeat(6) : ''}
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                    <div className="block-more">
                        {LINKS.map(l => (
                            <a key={l.label} href={l.href} {...(l.href.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}>{l.label}</a>
                        ))}
                        <EmailButton>Email</EmailButton>
                    </div>
                </div>

                <button
                    ref={eyeRef}
                    type="button"
                    className="block-eye"
                    aria-expanded={open}
                    aria-controls="block-menu"
                    aria-label={open ? 'Close menu' : 'Open menu'}
                    onClick={() => setOpen(o => !o)}
                ><i /></button>

                <div ref={rowRef} className="block-row" inert={open ? '' : undefined}>
                    {arrow(-1, '‹', 'Previous')}
                    <button type="button" className="block-now" onClick={() => setOpen(true)} aria-label={`${name}. Open menu`}>
                        <span className="block-name"><MorphText still>{name}</MorphText></span>
                        <span className="block-line"><MorphText still>{aside ?? view.line}</MorphText></span>
                    </button>
                    {arrow(1, '›', 'Next')}
                    <span key={offer ? offer.label ?? 'email' : 'tour'} className="block-offer">
                        {!offer ? <button type="button" onClick={startTour}>Take the tour</button>
                            : offer.email ? <EmailButton>Email me</EmailButton>
                                : <a href={offer.href} {...(offer.out && { target: '_blank', rel: 'noopener noreferrer' })}>{offer.label}</a>}
                    </span>
                </div>

                <div className="block-foot" inert={open ? undefined : ''}>
                    <button type="button" onClick={toggleMute} aria-pressed={!isMuted}><MorphText>{isMuted ? 'Sound off' : 'Sound on'}</MorphText></button>
                    <button type="button" className="block-tour" onClick={startTour}>Take the tour</button>
                </div>
                <i className="block-gone" aria-hidden="true" />
            </nav>
            {tour && <Suspense fallback={null}><Tour origin={tour} onClose={endTour} /></Suspense>}
        </>
    )
}
