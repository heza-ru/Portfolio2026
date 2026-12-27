import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { calm } from '../expression/spring'
import { TYPED, DRAWN } from '../data/roleLetters'

const WORDS = ['ENGINEER', 'DESIGNER', 'CONSULTANT']

/* The three words hold every letter of the job title: [word, letter] for each */
const TITLE = [
    [[1, 2], [2, 7], [2, 5], [1, 1], [2, 3]],                                   // SALES
    [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7]],           // ENGINEER
]
const USED = new Set(TITLE.flat().map(String))

const clamp01 = (v) => Math.min(1, Math.max(0, v))

/** What a letter is before it is a letter: typed, drawn or asked. */
function Raw({ word, char }) {
    if (word === 0) return <span className="role-raw is-typed">{TYPED[char].join('\n')}</span>
    if (word === 2) return <span className="role-raw is-asked">?</span>
    const [outline, handles, anchors, controls] = DRAWN[char]
    return (
        <svg className="role-raw is-drawn" viewBox="0 0 1000 1000">
            <path d={outline} />
            <path d={handles} className="is-handle" />
            <path d={controls} className="is-control" />
            <path d={anchors} className="is-anchor" />
        </svg>
    )
}

/**
 * The opening of "Who I am". Each word arrives in its own raw material and
 * resolves as it scrolls in; then the spare letters go and the rest regroup
 * into the job title. Touch a letter and it shows what it was made from.
 *
 * The first half follows the scroll. The regrouping plays by itself once the
 * scroll passes a point, so nobody is ever left reading a half-made word.
 */
export default function Roles({ isReady }) {
    const trackRef = useRef(null)

    useEffect(() => {
        if (!isReady || calm()) return
        const track = trackRef.current
        const stage = track.firstElementChild
        const words = [...stage.querySelectorAll('.role-word')].map(w => [...w.children])
        const title = stage.querySelector('.role-title')
        const spots = [...title.querySelectorAll('i')]
        const spare = words.flatMap((w, i) => w.filter((_, j) => !USED.has(`${i},${j}`)))
        let tl = null
        let joined = false

        const build = () => {
            const at = tl?.time() ?? 0
            tl?.revert()
            /* read everything first, then write */
            const size = (el) => parseFloat(getComputedStyle(el).fontSize)
            const scale = size(spots[0]) / size(words[0][0])
            const moves = TITLE.flat().map(([w, l], i) => {
                const el = words[w][l]
                return {
                    el,
                    x: title.offsetLeft + spots[i].offsetLeft - el.offsetLeft,
                    y: title.offsetTop + spots[i].offsetTop - el.offsetTop,
                }
            })
            tl = gsap.timeline({ paused: true })
            /* the spares go back to what they were made from, then go out */
            tl.fromTo(spare, { '--back': 1 }, { '--back': 0, duration: 0.45, ease: 'power2.inOut', stagger: { amount: 0.25, from: 'random' } }, 0)
            tl.to(spare, { autoAlpha: 0, duration: 0.4, ease: 'power1.in', stagger: { amount: 0.25, from: 'random' } }, 0.4)
            /* across and down run on different curves, so every letter flies an arc */
            moves.forEach(({ el, x, y }, i) => {
                const t = i < TITLE[0].length ? 0.55 + i * 0.09 : 0.45 + (i - TITLE[0].length) * 0.03
                tl.to(el, { x, scale, duration: 1.05, ease: 'power3.inOut' }, t)
                tl.to(el, { y, duration: 1.05, ease: 'back.inOut(1.3)' }, t)
            })
            tl.time(at)
            if (joined) tl.play()
        }

        const update = () => {
            const vh = window.innerHeight
            const top = track.getBoundingClientRect().top
            const entered = clamp01(1 - top / vh)
            words.forEach((letters, w) => {
                const row = clamp01((entered - 0.42 - w * 0.13) / 0.3) * (letters.length + 2)
                letters.forEach((el, l) => el.style.setProperty('--set', clamp01((row - l) / 3).toFixed(3)))
            })
            const join = -top > vh * 0.3
            if (join !== joined) {
                joined = join
                tl?.timeScale(join ? 1 : 1.6)[join ? 'play' : 'reverse']()
            }
        }

        const trigger = ScrollTrigger.create({ trigger: track, start: 'top bottom', end: 'bottom top', onUpdate: update, onRefresh: update })
        update()

        let gone = false
        let sized = null
        Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 800))]).then(() => {
            if (gone) return
            sized = new ResizeObserver(build)     // also fires once now
            sized.observe(stage)
        })
        return () => {
            gone = true
            sized?.disconnect()
            trigger.kill()
            tl?.revert()
        }
    }, [isReady])

    return (
        <section ref={trackRef} id="about" className="roles">
            <div className="roles-stage">
                <p className="sr-only">Engineer, designer, consultant. Put together: Sales Engineer.</p>
                {WORDS.map((word, w) => (
                    <div key={word} className="role-word" aria-hidden="true">
                        {[...word].map((char, l) => (
                            <span key={l} className="role-letter">
                                <b>{char}</b>
                                <Raw word={w} char={char} />
                            </span>
                        ))}
                    </div>
                ))}
                {/* never seen: where each letter of the title lands */}
                <div className="role-title" aria-hidden="true">
                    <span>{[...'SALES'].map((c, i) => <i key={i}>{c}</i>)}</span>
                    <span>{[...'ENGINEER'].map((c, i) => <i key={i}>{c}</i>)}</span>
                </div>
            </div>
        </section>
    )
}
