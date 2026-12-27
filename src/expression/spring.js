export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** A value on a spring. Solved exactly for each frame, so it feels the same at
    60 and 120 Hz and cannot blow up after a slow frame.
    `hz` is how fast it moves, `ring` how much it overshoots (0 = none, towards 1 = a lot). */
export class Spring {
    constructor(x = 0, hz = 4, ring = 0.3) {
        this.x = this.to = x
        this.v = 0
        this.tune(hz, ring)
    }

    tune(hz, ring) {
        const w = hz * 2 * Math.PI
        this.decay = w * (1 - ring)
        this.wd = w * Math.sqrt(1 - (1 - ring) ** 2) || 1e-4
    }

    step(dt) {
        const e = Math.exp(-this.decay * dt), c = Math.cos(this.wd * dt), s = Math.sin(this.wd * dt)
        const d = this.x - this.to
        const b = (this.v + this.decay * d) / this.wd
        this.x = this.to + e * (d * c + b * s)
        this.v = e * (this.v * c - (this.decay * b + this.wd * d) * s)
        return this.x
    }

    set(x) { this.x = this.to = x; this.v = 0 }
}

/** Milliseconds since the first call, in steps of at most three frames, so an
    animation waits out a busy moment instead of skipping ahead. */
export function stopwatch() {
    let last = null, t = 0
    return (now) => {
        if (last !== null) t += Math.min(50, Math.max(0, now - last))
        last = now
        return t
    }
}

/** The same kind of spring as a CSS easing, for the Web Animations API. */
export const SPRING = 'linear(0, 0.24 7%, 0.82 16%, 1.12 24%, 1.19 29%, 1.13 37%, 0.98 50%, 0.95 58%, 0.98 70%, 1.01 82%, 1)'
