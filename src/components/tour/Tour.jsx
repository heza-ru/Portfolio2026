import { useEffect, useMemo, useRef, useState } from 'react'
import { useLenis } from '@studio-freight/react-lenis'
import { CUES, ROUTES, greeting } from '../../data/tour'
import { RAMP } from '../../utils/glyphs'
import { calm } from '../../expression/spring'
import MorphText from '../../expression/MorphText'
import EmailButton from '../EmailButton'
import { createFlood } from './flood'
import { createHand } from './hand'
import { createVoice } from './voice'
import { whatIs, whereIs } from './places'
import './tour.css'

const wait = (ms) => new Promise(r => setTimeout(r, ms))
const frame = () => new Promise(r => requestAnimationFrame(r))
const GAP = 520             // the breath between two lines
const PATIENCE = 18000      // how long to wait for the next press on the form

/** One caption line at a time, whole, each word lighting up as it is said. */
function Caption({ id, word }) {
    const { lines, line } = useMemo(() => {
        let n = 0
        const lines = CUES[id].say.map(text => text.split(/\s+/).map(w => ({ w, n: n++ })))
        return { lines, line: (i) => Math.max(0, lines.findIndex(l => l.at(-1).n >= i)) }
    }, [id])
    const at = line(Math.max(0, word))
    return (
        <p className="tour-line">
            <span className="x-said" aria-live="polite">{CUES[id].say.join(' ')}</span>
            <span key={`${id}-${at}`} className="tour-words" aria-hidden="true">
                {lines[at].map(({ w, n }) => <span key={n} className={n <= word ? 'is-said' : ''}>{w} </span>)}
            </span>
        </p>
    )
}

/** A mouth made of glyphs: opens on every word, closes between them. */
function Mouth({ word, speaking }) {
    const ref = useRef(null)
    const beat = useRef(0)
    useEffect(() => { beat.current = 1 }, [word])
    useEffect(() => {
        const el = ref.current
        if (!speaking) { el.textContent = '-----'; return }
        const timer = setInterval(() => {
            beat.current *= 0.8
            el.textContent = Array.from({ length: 5 }, (_, i) => {
                const v = (0.12 + beat.current * 0.8) * (1 - Math.abs(i - 2) * 0.22) * (0.65 + Math.random() * 0.35)
                return RAMP[Math.max(1, Math.round(v * (RAMP.length - 1)))]
            }).join('')
        }, 60)
        return () => clearInterval(timer)
    }, [speaking])
    return <span ref={ref} className="tour-mouth" aria-hidden="true" />
}

/**
 * The guided tour. Opens on a screen of glyphs, asks one question, then walks
 * the page while talking. Anything the visitor does pauses it; nothing they do
 * loses their place.
 */
export default function Tour({ origin, onClose }) {
    const lenis = useLenis()
    const canvasRef = useRef(null)
    const askRef = useRef(null)
    const barRef = useRef(null)
    const kit = useRef(null)
    const [scene, setScene] = useState('open')          // open, ask, play, over
    const [route, setRoute] = useState(null)
    const [at, setAt] = useState(0)
    const [paused, setPaused] = useState(false)
    const [line, setLine] = useState({ id: null, word: -1 })
    const [speaking, setSpeaking] = useState(false)
    /* the route's effects must not restart when Lenis hands over its instance */
    const lenisRef = useRef(lenis)
    lenisRef.current = lenis

    const jump = (y) => {
        if (lenisRef.current) lenisRef.current.scrollTo(y, { immediate: true, force: true })
        else window.scrollTo(0, y)
    }

    const say = async (id) => {
        setLine({ id, word: -1 })
        setSpeaking(true)
        const done = await kit.current.voice.say(id, (word) => setLine({ id, word }))
        setSpeaking(false)
        return done
    }

    /* ── Opening ── */
    useEffect(() => {
        const voice = createVoice(), hand = createHand(), flood = createFlood(canvasRef.current)
        kit.current = { voice, hand, flood }
        let gone = false
        const html = document.documentElement
        html.classList.add('is-touring')
        window.dispatchEvent(new CustomEvent('duck', { detail: true }))
        ;(async () => {
            const hello = greeting(new Date().getHours())
            voice.unlock(hello)
            lenisRef.current?.stop()
            if (!calm()) await flood.spell('HELLO', origin.x, origin.y)
            if (gone) return
            setScene('ask')
            flood.clear()
            if (!await say(hello) || gone) return
            await wait(260)
            if (!gone) await say('ask')
        })()
        return () => {
            gone = true
            voice.stop()
            hand.dispose()
            flood.clear()
            html.classList.remove('is-touring')
            window.dispatchEvent(new CustomEvent('duck', { detail: false }))
            lenisRef.current?.start()
        }
    }, [origin])

    /* the question is a dialog: focus goes in, Tab stays in, Escape leaves */
    useEffect(() => {
        if (scene !== 'ask') return
        const box = askRef.current
        box.querySelector('button').focus({ preventScroll: true })
        const onKey = (e) => {
            if (e.key !== 'Tab') return
            const all = [...box.querySelectorAll('button')]
            const edge = e.shiftKey ? all[0] : all.at(-1)
            if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0]).focus() }
        }
        box.addEventListener('keydown', onKey)
        return () => box.removeEventListener('keydown', onKey)
    }, [scene])

    const choose = async (r) => {
        kit.current.voice.stop()
        /* the screen is covered, so go to the first stop before it opens */
        jump(whereIs(CUES[r.cues[0]].at))
        r.cues.forEach(id => kit.current.voice.preload(id))
        setLine({ id: null, word: -1 })
        setRoute(r)
        setAt(0)
        setScene('play')
        lenisRef.current?.start()
        requestAnimationFrame(() => barRef.current?.focus({ preventScroll: true }))
    }

    /* ── Walking and talking: one run per line ── */
    useEffect(() => {
        if (scene !== 'play' || !route || paused) return
        let live = true
        const { voice, hand, flood } = kit.current
        const id = route.cues[at], cue = CUES[id]
        const off = []

        const travel = async () => {
            const from = window.scrollY, to = whereIs(cue.at)
            const far = Math.abs(to - from) / window.innerHeight
            if (far < 0.01) return
            if (calm()) return jump(to)
            if (far > 1.7) {
                await flood.cover()
                if (!live) return
                jump(whereIs(cue.at))
                await wait(180)         // the section starts itself up behind the cover
                flood.open()
                return
            }
            const t0 = performance.now(), ms = 700 + far * 650
            while (live) {
                const k = Math.min(1, (performance.now() - t0) / ms)
                jump(from + (to - from) * (k < 0.5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2))
                if (k >= 1) return
                await frame()
            }
        }

        const claimed = () => new Promise((resolve) => {
            const form = document.querySelector('.play-form')
            let timer = setTimeout(() => resolve(null), PATIENCE)
            const busy = () => { clearTimeout(timer); timer = setTimeout(() => resolve(null), PATIENCE) }
            const end = (e) => resolve(e.detail)
            form?.addEventListener('click', busy)
            window.addEventListener('claim-done', end)
            off.push(() => {
                clearTimeout(timer)
                form?.removeEventListener('click', busy)
                window.removeEventListener('claim-done', end)
            })
        })

        ;(async () => {
            hand.stop()
            const going = travel()
            /* set off just before the first word */
            await Promise.race([going, wait(at ? 550 : 900)])
            if (!live) return
            if (cue.show === 'lens') hand.wander()
            else going.then(() => { if (live) hand.point(whatIs(cue.at)) })

            if (cue.show === 'rows') {
                const rows = [...document.querySelectorAll('.recog-row')]
                const mark = (n) => rows.forEach((r, i) => r.classList.toggle('is-pointed', n.includes(i)))
                const split = CUES[id].say[0].split(/\s+/).length
                off.push(() => mark([]))
                setSpeaking(true)
                setLine({ id, word: -1 })
                const ok = await voice.say(id, (word) => {
                    setLine({ id, word })
                    mark(word < split ? prizes(rows) : award(rows))
                })
                setSpeaking(false)
                if (!ok || !live) return
            } else if (!await say(id) || !live) return

            await going
            if (cue.show === 'claim') {
                const res = await claimed()
                if (!live) return
                await wait(350)
                if (!live || !await say(!res ? 'claim-skip' : res.helped ? 'claim-helped' : 'claim-alone') || !live) return
            }
            await wait(GAP)
            if (!live) return
            hand.stop()
            if (at + 1 < route.cues.length) setAt(at + 1)
            else setScene('over')
        })()

        return () => {
            live = false
            off.forEach(f => f())
            hand.stop()
            flood.clear()
            voice.stop()
            setSpeaking(false)
        }
    }, [scene, route, at, paused])

    /* ── The visitor always comes first ── */
    useEffect(() => {
        const inBar = (e) => e.target.closest?.('.tour-bar, .tour-ask')
        const step = (d) => {
            setPaused(false)
            setAt(a => Math.max(0, Math.min(route.cues.length - 1, a + d)))
        }
        const onKey = (e) => {
            if (e.key === 'Escape') return onClose()
            if (scene !== 'play' || e.metaKey || e.ctrlKey || e.altKey) return
            if (e.key === 'ArrowRight') { e.stopPropagation(); return step(1) }
            if (e.key === 'ArrowLeft') { e.stopPropagation(); return step(-1) }
            if (e.key === ' ' && !e.target.closest?.('button, a')) { e.preventDefault(); return setPaused(p => !p) }
            if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key)) setPaused(true)
        }
        const onTake = (e) => { if (scene === 'play' && e.isTrusted && (e.type === 'wheel' || (!inBar(e) && !e.target.closest?.('.play-form, .ft-block')))) setPaused(true) }
        /* the path, not closest(): a button on the form may be gone by the time this runs */
        const onForm = (e) => e.composedPath().some(n => n.classList?.contains('play-form'))
        const onClick = (e) => { if (scene === 'play' && e.isTrusted && !inBar(e) && !onForm(e) && e.target.closest?.('a, button')) setPaused(true) }
        const onHide = () => { if (document.hidden && scene === 'play') setPaused(true) }
        window.addEventListener('keydown', onKey, true)
        window.addEventListener('wheel', onTake, { passive: true })
        window.addEventListener('touchmove', onTake, { passive: true })
        window.addEventListener('click', onClick)
        document.addEventListener('visibilitychange', onHide)
        return () => {
            window.removeEventListener('keydown', onKey, true)
            window.removeEventListener('wheel', onTake)
            window.removeEventListener('touchmove', onTake)
            window.removeEventListener('click', onClick)
            document.removeEventListener('visibilitychange', onHide)
        }
    }, [scene, route, onClose])

    /* keep the stages clear of the strip */
    useEffect(() => {
        const bar = barRef.current
        if (!bar) return
        const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--tour-h', `${bar.offsetHeight}px`))
        ro.observe(bar)
        return () => { ro.disconnect(); document.documentElement.style.removeProperty('--tour-h') }
    }, [route])

    const again = () => { lenisRef.current?.stop(); setPaused(false); setRoute(null); setLine({ id: 'ask', word: 99 }); setScene('ask') }

    return (
        <>
            <canvas ref={canvasRef} className="tour-flood" aria-hidden="true" />
            {(scene === 'ask' || scene === 'play') && (
                <div
                    ref={askRef}
                    className={`tour-ask${scene === 'play' ? ' is-cut' : ''}`}
                    role="dialog"
                    aria-modal="true"
                    aria-label="What brings you here?"
                    inert={scene === 'play' ? '' : undefined}
                >
                    <div className="tour-ask-in">
                        <div className="tour-ask-say">{line.id && scene === 'ask' && <Caption {...line} />}</div>
                        <ul>
                            {ROUTES.map(r => (
                                <li key={r.label}><button type="button" onClick={() => choose(r)}>{r.label}</button></li>
                            ))}
                        </ul>
                        <button type="button" className="tour-leave" onClick={onClose}>I’ll look around myself</button>
                    </div>
                </div>
            )}
            {route && (
                <div ref={barRef} className="tour-bar" role="region" aria-label="Guided tour" tabIndex={-1}>
                    <div className="tour-progress" aria-hidden="true">
                        {route.cues.map((id, i) => <i key={id} className={i < at || scene === 'over' ? 'is-done' : i === at ? 'is-now' : ''} />)}
                    </div>
                    <Mouth word={line.word} speaking={speaking && !paused} />
                    {line.id ? <Caption {...line} /> : <p className="tour-line" />}
                    <div className="tour-keys">
                        {scene === 'over' ? (
                            <>
                                <EmailButton className="tour-main">Email me</EmailButton>
                                <button type="button" onClick={again}>Another route</button>
                            </>
                        ) : (
                            <>
                                <button type="button" aria-label="Previous stop" disabled={at === 0} onClick={() => { setPaused(false); setAt(at - 1) }}>‹</button>
                                <button type="button" className="tour-main" onClick={() => setPaused(!paused)}>
                                    <MorphText>{paused ? 'Keep going' : 'Pause'}</MorphText>
                                </button>
                                <button type="button" aria-label="Next stop" disabled={at === route.cues.length - 1} onClick={() => { setPaused(false); setAt(at + 1) }}>›</button>
                            </>
                        )}
                        <button type="button" onClick={onClose}>End</button>
                    </div>
                </div>
            )}
        </>
    )
}

const named = (rows, re) => rows.flatMap((r, i) => (re.test(r.textContent) ? [i] : []))
const prizes = (rows) => named(rows, /GitHub/)
const award = (rows) => named(rows, /Best/)
