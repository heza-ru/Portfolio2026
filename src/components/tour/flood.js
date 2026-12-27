import { RAMP } from '../../utils/glyphs'
import { stopwatch } from '../../expression/spring'

/* The screen filling up with glyphs, cell by cell, until it is solid. Used to
   open the tour (spelling a word on the way) and to cover jumps between
   sections. Each cell climbs the site's ramp from empty to full. */
const STEPS = RAMP.length          // 0 = clear, 1..STEPS-1 = glyphs, STEPS = solid
const CREAM = '#F0EDE8', INK = '#0A0A0A'

export function createFlood(canvas) {
    const ctx = canvas.getContext('2d')
    let cols = 0, rows = 0, cw = 0, ch = 0, pr = 1
    let level = new Uint8Array(0), noise = new Float32Array(0)
    let sprites = null, raf = 0, settle = null

    const layout = () => {
        const w = window.innerWidth, h = window.innerHeight
        pr = Math.min(window.devicePixelRatio, 2)
        canvas.width = Math.round(w * pr)
        canvas.height = Math.round(h * pr)
        const size = Math.max(9, Math.min(15, w / 90))
        cols = Math.ceil(w / size)
        rows = Math.ceil(h / (size * 1.5))
        cw = canvas.width / cols
        ch = canvas.height / rows
        level = new Uint8Array(cols * rows)
        noise = Float32Array.from(level, () => Math.random())
        /* one strip of glyphs per colour, drawn once */
        sprites = [CREAM, INK].map((ink) => {
            const s = document.createElement('canvas')
            s.width = Math.ceil(cw) * STEPS
            s.height = Math.ceil(ch)
            const g = s.getContext('2d')
            g.font = `bold ${Math.round(ch * 0.9)}px "IBM Plex Mono", monospace`
            g.textAlign = 'center'
            g.textBaseline = 'middle'
            g.fillStyle = ink
            for (let i = 0; i < STEPS; i++) g.fillText(RAMP[i], (i + 0.5) * Math.ceil(cw), s.height / 2)
            return s
        })
    }

    const put = (i, l, fill, inverse) => {
        const key = l + (inverse ? 32 : 0)
        if (level[i] === key) return
        level[i] = key
        const x = Math.floor((i % cols) * cw), y = Math.floor(Math.floor(i / cols) * ch)
        const w = Math.ceil(cw), h = Math.ceil(ch)
        if (l === 0) { ctx.clearRect(x, y, w, h); return }
        ctx.fillStyle = l >= STEPS ? fill : inverse ? CREAM : INK
        ctx.fillRect(x, y, w, h)
        if (l < STEPS) ctx.drawImage(sprites[inverse ? 1 : 0], l * w, 0, w, h, x, y, w, h)
    }

    /** `delay(col, row)` 0..1 says when a cell starts; `rising` fills, otherwise it clears. */
    const run = (ms, delay, fill, rising) => new Promise((resolve) => {
        cancelAnimationFrame(raf)
        settle?.()
        settle = resolve
        const starts = new Float32Array(level.length)
        let far = 0.0001
        for (let i = 0; i < starts.length; i++) {
            starts[i] = delay(i % cols, Math.floor(i / cols))
            far = Math.max(far, starts[i])
        }
        for (let i = 0; i < starts.length; i++) starts[i] = starts[i] / far * 0.55 + noise[i] * 0.2
        const clock = stopwatch()
        const tick = (now) => {
            const t = Math.min(1, clock(now) / ms)
            for (let i = 0; i < starts.length; i++) {
                const p = Math.min(1, Math.max(0, (t - starts[i]) / 0.25))
                put(i, Math.round((rising ? p : 1 - p) * STEPS), fill, false)
            }
            if (t < 1) raf = requestAnimationFrame(tick)
            else { settle = null; resolve() }
        }
        raf = requestAnimationFrame(tick)
    })

    /** Which cells a big word covers. */
    const mask = (word) => {
        const m = document.createElement('canvas')
        m.width = cols
        m.height = rows
        const g = m.getContext('2d', { willReadFrequently: true })
        /* cells are taller than wide, so the word is squeezed to match */
        const squash = cw / ch
        let size = rows * 1.6
        g.font = `700 ${size}px "Clash Display", sans-serif`
        size *= Math.min(1, cols * 0.86 / g.measureText(word).width, rows * 0.8 / (size * 0.72 * squash))
        g.setTransform(1, 0, 0, squash, cols / 2, rows / 2)
        g.font = `700 ${size}px "Clash Display", sans-serif`
        g.textAlign = 'center'
        g.textBaseline = 'alphabetic'
        g.fillText(word, 0, size * 0.36)
        const px = g.getImageData(0, 0, cols, rows).data
        return Uint8Array.from({ length: cols * rows }, (_, i) => (px[i * 4 + 3] > 110 ? 1 : 0))
    }

    return {
        /** Glyphs race out from a point, spell `word`, shimmer, then go solid cream. */
        async spell(word, x, y) {
            layout()
            const ox = x / window.innerWidth * cols, oy = y / window.innerHeight * rows
            const on = mask(word)
            await new Promise((resolve) => {
                settle = resolve
                const clock = stopwatch()
                const IN = 900, HOLD = 750, OUT = 650
                const far = Math.max(...[[0, 0], [cols, 0], [0, rows], [cols, rows]]
                    .map(([a, b]) => Math.hypot((a - ox) * cw, (b - oy) * ch)))
                let beat = -1
                const tick = (now) => {
                    const t = clock(now)
                    const b = Math.floor(t / 50)
                    const fresh = b !== beat
                    beat = b
                    for (let i = 0; i < level.length; i++) {
                        const c = i % cols, r = Math.floor(i / cols)
                        const d = Math.hypot((c - ox) * cw, (r - oy) * ch) / far
                        const p = (t / IN - d * 0.7 - noise[i] * 0.12) / 0.18          // the wave front
                        if (p <= 0) continue
                        const q = (t - IN - HOLD) / OUT - (Math.abs(r / rows - 0.5) * 0.9 + noise[i] * 0.25)   // then outwards from the centre line
                        if (q > 0) { put(i, Math.min(STEPS, Math.ceil(q * 5 * STEPS)), CREAM, true); continue }
                        if (p < 1) { put(i, Math.max(1, Math.round(p * (STEPS - 1))), CREAM, false); continue }
                        if (!fresh) continue
                        /* the word is cream and dense, the ground dark and quiet */
                        if (on[i]) put(i, STEPS - 1 - Math.floor(Math.random() * 4), CREAM, true)
                        else put(i, Math.random() < 0.06 ? 2 : 1, CREAM, false)
                    }
                    if (t < IN + HOLD + OUT * 1.45) raf = requestAnimationFrame(tick)
                    else {
                        for (let i = 0; i < level.length; i++) put(i, STEPS, CREAM, false)
                        settle = null
                        resolve()
                    }
                }
                raf = requestAnimationFrame(tick)
            })
        },
        /** Closes on the centre line, like the site's cut in reverse. */
        cover: () => {
            layout()
            return run(520, (c, r) => 1 - Math.abs(r / rows - 0.5) * 2, INK, true)
        },
        /** And opens from it. */
        open: () => run(700, (c, r) => Math.abs(r / rows - 0.5) * 2, INK, false),
        clear() {
            cancelAnimationFrame(raf)
            settle?.()
            settle = null
            ctx.clearRect(0, 0, canvas.width, canvas.height)
            level.fill(0)
        },
    }
}
