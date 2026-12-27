/* What a visitor is looking at, and what to say about it.
   No DOM in here: rectangles and numbers in, numbers out. */

/** Share of a bell curve lying below x standard deviations. */
const below = (x) => 1 / (1 + Math.exp(-1.702 * x))

export function softmax(scores, heat = 1) {
    const top = Math.max(...scores)
    const e = scores.map(s => Math.exp((s - top) / heat))
    const sum = e.reduce((a, b) => a + b, 0)
    return e.map(v => v / sum)
}

/** 0 when one option has everything, 1 when all are equal. */
export const doubt = (a) => 0 - a.reduce((h, p) => h + (p > 1e-9 ? p * Math.log(p) : 0), 0) / Math.log(a.length)

/**
 * Attention over the sections of the page.
 *
 * A reader's gaze is a soft spot a little above the middle of the screen that
 * runs ahead of the scroll. The share of it on each section, the pointer and
 * recent presses are scored together and put through a softmax, then smoothed
 * over time. Fast scrolling raises the heat, so nobody is a clear winner while
 * the page is flying past.
 */
export function createAttention(n) {
    let a = Array(n).fill(0)
    let at = 0
    const pressed = Array(n).fill(0)
    const seen = Array(n).fill(0)       // seconds of attention each has had
    a[0] = 1

    return {
        press(i) { if (i >= 0) pressed[i] = 1 },
        seen,
        /** edges: top of each section and the end of the last, in px from the top
            of the screen. speed: px/s. pointer: section index or -1. */
        step(dt, { edges, height, speed, pointer }) {
            const lead = Math.max(-0.3, Math.min(0.3, speed / height * 0.16)) * height
            const gaze = height * 0.45 + lead, spread = height * 0.17
            const hurry = Math.min(1, Math.abs(speed) / (height * 3))
            const scores = a.map((_, i) => {
                const share = below((edges[i + 1] - gaze) / spread) - below((edges[i] - gaze) / spread)
                pressed[i] *= Math.exp(-dt / 3)
                return Math.log(Math.max(share, 1e-6)) + (i === pointer ? 0.7 * (1 - hurry) : 0) + pressed[i] * 0.9
            })
            const now = softmax(scores, 0.7 + hurry * 0.9)
            const k = 1 - Math.exp(-dt / 0.14)
            a = a.map((v, i) => v + (now[i] - v) * k)
            a.forEach((v, i) => { seen[i] += v * dt * (1 - hurry) })
            /* a new leader has to win clearly, so a border never flickers */
            const lead1 = a.indexOf(Math.max(...a))
            if (a[lead1] > a[at] + 0.12) at = lead1
            return { at, a, doubt: doubt(a) }
        },
    }
}

/**
 * Picks a line by matching what the visitor is doing (the query) with what each
 * line is for (its key): dot products through a softmax, like one attention head.
 * The line already up gets a small bonus, so it only changes for a better one.
 */
export function pickLine(query, lines, current) {
    const scores = lines.map((l, i) => l.key.reduce((s, k, d) => s + k * query[d], 0) * 4 + (i === 0 ? 1.2 : 0) + (l === current ? 0.5 : 0))
    const a = softmax(scores)
    return lines[a.indexOf(Math.max(...a))]
}

/**
 * Where a floating bar gets in the way least.
 * spots: { x, y, w, h, bias }[]; things: { left, top, right, bottom, weight }[].
 * Returns the index of the best spot; moving from `current` has to be worth it.
 */
export function placeBar(spots, things, current) {
    const GAP = 8
    /* one yardstick for all, so a smaller bar gets credit for hiding less */
    const area = Math.max(...spots.map(s => s.w * s.h))
    const cost = spots.map((s, i) => {
        const covered = things.reduce((sum, t) => {
            const w = Math.min(t.right, s.x + s.w + GAP) - Math.max(t.left, s.x - GAP)
            const h = Math.min(t.bottom, s.y + s.h + GAP) - Math.max(t.top, s.y - GAP)
            return sum + (w > 0 && h > 0 ? w * h * t.weight / area : 0)
        }, 0)
        return covered + s.bias + (i === current ? 0 : 0.12)
    })
    return cost.indexOf(Math.min(...cost))
}
