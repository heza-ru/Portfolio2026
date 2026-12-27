import { useEffect, useRef, useState } from 'react'
import MorphText from '../expression/MorphText'
import { calm } from '../expression/spring'
import { hush, speak, touring } from '../utils/siteVoice'

/* Every label twice: as the system says it, and as a person would.
   `right` is the option that gets you paid. */
const ROWS = [
    { code: 'Claim class', ask: 'What did you take?', right: 1, nudge: 'It was a taxi, remember?',
        options: [['ZT-01', 'Flight'], ['ZT-04', 'Taxi'], ['ZT-19', 'Hotel']] },
    { code: 'Cost object (WBS)', ask: 'Who was it for?', right: 0, nudge: 'Think back. You were seeing a customer.',
        options: [['K-7110', 'Customer'], ['K-7101', 'My team'], ['K-7011', 'Myself']] },
    { code: 'Tax ind.', ask: 'Got the receipt?', right: 0, nudge: 'You do have it. Check your pocket.',
        options: [['V0', 'Yes'], ['V7', 'No'], ['VX', 'Ate it']] },
    { code: 'Doc. action', ask: 'All done?', right: 1, nudge: 'You’re so close. Just send it.',
        options: [['Hold', 'Wait'], ['Post', 'Send it'], ['Park', 'Give up']] },
]
const ACTION = ROWS.length - 1
const ERRORS = [
    'Error F5 702: entry invalid.',
    'Error F5 702: still invalid. See error F5 702.',
    'Error F5 703: too many F5 702 errors.',
    'Contact your administrator. They are on leave.',
]
/* the words are here and in data/tour.js, where they are recorded from */
const DEAD_CUE = { 0: 'form-held', 2: 'form-parked' }
const DEAD = { 0: 'Held. Nobody knows where.', 2: 'Parked, next to the others from 2011.' }

const FRESH = { mode: 'alone', at: 0, picks: [], misses: 0, said: 'Ready. Fields marked with nothing are mandatory.', alone: null, helped: null }
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const since = (t) => Math.max(1, Math.round((performance.now() - t) / 1000))

/** A day at work in one form: try it alone, then with help. The form stays the
    same and only its words change, which is roughly what I show people for a living. */
export default function ClaimForm() {
    const [s, setS] = useState(FRESH)
    const { mode, at, picks, misses, said, alone, helped } = s
    const formRef = useRef(null), startRef = useRef(0), touched = useRef(false)
    const help = mode === 'help', done = mode === 'done'

    /* buttons switch off behind you, so the focus has to be moved along */
    useEffect(() => {
        if (!touched.current) return
        const next = done ? '.play-result button' : help ? `[data-row="${at}"] button` : '[data-row="0"] button'
        const button = formRef.current.querySelector(next)
        button.focus({ preventScroll: true })
        /* short screens: bring it clear of the edge and of the block below */
        const { top, bottom } = button.getBoundingClientRect()
        const off = Math.min(0, top - 90) + Math.max(0, bottom - window.innerHeight + 110)
        if (off) window.scrollBy({ top: off, behavior: calm() ? 'auto' : 'smooth' })
    }, [mode, at, help, done])

    useEffect(() => hush, [])

    const finish = (next) => {
        setS({ ...s, ...next, mode: 'done' })
        /* on the tour, the tour has the last word */
        speak(touring() ? null : next.helped ? 'claim-helped' : 'claim-alone')
        window.dispatchEvent(new CustomEvent('claim-done', { detail: { helped: Boolean(next.helped) } }))
    }

    const press = (row, k) => {
        touched.current = true
        const now = picks.slice()
        now[row] = k
        if (help) {
            if (k !== ROWS[row].right) {
                speak(`form-nudge-${row}`)
                return setS({ ...s, said: ROWS[row].nudge })
            }
            if (row === ACTION) return finish({ picks: now, helped: count(since(startRef.current), 'second') })
            speak(`form-yes-${row}`)
            return setS({ ...s, picks: now, at: row + 1, said: ['Yep, that’s the one.', 'Good, keep going.', 'Nice. Last one.'][row] })
        }
        startRef.current ||= performance.now()
        if (row !== ACTION) {
            speak(null)
            return setS({ ...s, picks: now })
        }
        if (ROWS.every((r, i) => now[i] === r.right)) {
            return finish({ alone: `${count(since(startRef.current), 'second')}, ${count(misses, 'dead end')}` })
        }
        speak(DEAD_CUE[k] ?? `form-error-${Math.min(misses, ERRORS.length - 1)}`)
        setS({ ...s, misses: misses + 1, said: DEAD[k] ?? ERRORS[Math.min(misses, ERRORS.length - 1)] })
        if (!calm()) formRef.current.animate({ translate: ['0', '-9px', '7px', '-4px', '0'] }, { duration: 320, easing: 'ease-out' })
    }

    const getHelp = () => {
        touched.current = true
        const tried = alone ?? (startRef.current ? `Gave up after ${count(since(startRef.current), 'second')}, ${count(misses, 'dead end')}` : 'Didn’t even try. Wise.')
        startRef.current = performance.now()
        speak('form-help')
        setS({ ...FRESH, mode: 'help', alone: tried, said: 'Okay, I’m here. One thing at a time.' })
    }
    const again = () => { speak('claim-again', { caption: true }); startRef.current = 0; setS(FRESH) }

    return (
        <section id="play" className="play">
            <div className="play-copy">
                <h2 className="play-title">Claim a taxi</h2>
                <p>You took a taxi to see a customer. You kept the receipt. This is the form that pays you back.</p>
            </div>

            <div ref={formRef} className="play-form" data-mode={mode} role="group" aria-label="A made-up expense form">
                <div className="play-body" inert={done ? '' : undefined}>
                    <div className="play-bar">
                        <MorphText>{mode === 'alone' ? 'FIN_EXP_0471' : 'Get your money back'}</MorphText>
                        <MorphText>{mode === 'alone' ? '480,00 INR' : '480 rupees'}</MorphText>
                    </div>
                    <div className="play-rows">
                        {ROWS.map((r, i) => (
                            <div key={r.code} data-row={i} role="group" aria-labelledby={`play-row-${i}`}
                                className={`play-row${help && i === at ? ' is-now' : ''}${help && i > at ? ' is-later' : ''}`}>
                                <p id={`play-row-${i}`}><MorphText>{mode === 'alone' ? r.code : r.ask}</MorphText></p>
                                <div className="play-options">
                                    {r.options.map(([code, plain], k) => (
                                        <button key={code} type="button" disabled={help && i !== at}
                                            aria-pressed={i === ACTION ? undefined : picks[i] === k}
                                            className={picks[i] === k ? 'is-picked' : ''}
                                            onClick={() => press(i, k)}>
                                            <MorphText still>{mode === 'alone' ? code : plain}</MorphText>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ))}
                        <i className="play-mark" style={{ '--at': at }} aria-hidden="true" />
                    </div>
                    <div className="play-foot">
                        <p aria-live="polite">{said}</p>
                        {mode === 'alone' && <button type="button" className="play-help" onClick={getHelp}>Help me</button>}
                    </div>
                </div>

                {done && (
                    <div className="play-result">
                        <p className="play-paid">{helped ? 'That’s my job.' : 'You did that alone?'}</p>
                        <dl>
                            <div><dt>Alone</dt><dd>{alone}</dd></div>
                            {helped && <div><dt>With help</dt><dd>{helped}, paid</dd></div>}
                        </dl>
                        <p>
                            {helped
                                ? 'The form is the same underneath. It just stopped being your problem. I show companies how that works on their own software.'
                                : 'Most people call someone by now. See what it’s like when the form helps.'}
                        </p>
                        <button type="button" className="play-help" onClick={helped ? again : getHelp}>{helped ? 'Start again' : 'Help me anyway'}</button>
                    </div>
                )}
            </div>
        </section>
    )
}
