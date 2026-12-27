import { CUES, spoken } from '../../data/tour'
import timings from '../../data/tourVoice.json'
import { lineUrl, soundUrl } from '../../utils/sounds'

/* Reads a cue out loud when it has been recorded (npm run voice), and keeps the
   same pace silently when it has not, so captions work either way. The recording
   is the clock: nothing here ever pushes it. */
const PACE = 0.34           // seconds a word, when nobody is speaking
const src = (id) => soundUrl(lineUrl(id))
const muted = () => document.documentElement.dataset.sound === 'off'

export const words = (id) => CUES[id].say.join(' ').split(/\s+/)

function pace(id) {
    let t = 0.15
    const starts = words(id).map((w) => {
        const at = t
        t += PACE * (0.6 + w.length * 0.08) + (/[.?!]$/.test(w) ? 0.55 : /,$/.test(w) ? 0.25 : 0)
        return at
    })
    return { starts, length: t }
}

function recorded(id) {
    const rec = timings[id]
    const n = words(id).length, m = rec.words.length
    /* a respelled line can have more or fewer words than its caption */
    return { starts: n === m ? rec.words : words(id).map((_, i) => rec.words[Math.floor(i * m / n)]), length: rec.length }
}

/* the one voice that is talking, if any: two of me at once would be too many */
let speaker = null
export const isTalking = () => Boolean(speaker)

export function createVoice() {
    const audio = new Audio()
    audio.preload = 'auto'
    let raf = 0, now = null
    const me = {}

    const stop = () => {
        cancelAnimationFrame(raf)
        audio.pause()
        now?.done(false)
        now = null
        if (speaker === me) speaker = null
    }
    me.stop = stop

    return {
        /** Phones only allow sound that starts inside a tap, so touch the player there. */
        unlock(id) {
            if (!timings[id]) return
            audio.src = src(id)
            audio.muted = true
            audio.play().then(() => { if (!now) audio.pause() }, () => {})
        },
        /** Resolves true at the end of the line, false if it was cut short. */
        say(id, onWord) {
            stop()
            speaker?.stop()
            speaker = me
            return new Promise((resolve) => {
                let live = Boolean(timings[id])
                let { starts, length } = live ? recorded(id) : pace(id)
                let clock = 0, last = performance.now(), at = -1
                const mine = now = { done: resolve }
                if (live) {
                    audio.src = src(id)
                    audio.muted = muted()
                    audio.play().catch(() => {
                        /* blocked or missing: carry on in silence */
                        if (now !== mine) return
                        live = false
                        ;({ starts, length } = pace(id))
                    })
                }
                const tick = (t) => {
                    if (now !== mine) return
                    raf = requestAnimationFrame(tick)
                    clock = live ? audio.currentTime : clock + Math.min(0.1, (t - last) / 1000)
                    last = t
                    if (live) audio.muted = muted()
                    let i = at
                    while (i + 1 < starts.length && starts[i + 1] <= clock) i++
                    if (i !== at) onWord(at = i)
                    if (live ? audio.ended || clock >= length + 0.4 : clock >= length) {
                        cancelAnimationFrame(raf)
                        now = null
                        if (speaker === me) speaker = null
                        resolve(true)
                    }
                }
                raf = requestAnimationFrame(tick)
            })
        },
        stop,
    }
}
