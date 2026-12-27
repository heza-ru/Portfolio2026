import { RAMP } from '../utils/glyphs'
import { calm, stopwatch } from './spring'

/* A press rings outwards through a small grid of glyphs. Drawn on a few reused
   canvases just big enough for the ring, so an idle page costs nothing. */
const POOL = 4
let pool = null, next = 0

const make = () => {
    const canvas = document.createElement('canvas')
    canvas.className = 'x-burst'
    canvas.setAttribute('aria-hidden', 'true')
    document.body.appendChild(canvas)
    return { canvas, ctx: canvas.getContext('2d'), raf: 0 }
}

export function burst(x, y, reach = 70) {
    if (calm()) return
    pool ??= Array.from({ length: POOL }, make)
    const b = pool[next++ % POOL]
    cancelAnimationFrame(b.raf)
    const { canvas, ctx } = b
    const pr = Math.min(window.devicePixelRatio, 2)
    const size = reach * 2 + 24
    canvas.width = canvas.height = size * pr
    canvas.style.cssText = `width:${size}px;height:${size}px;transform:translate(${x - size / 2}px,${y - size / 2}px);display:block`
    ctx.setTransform(pr, 0, 0, pr, size / 2 * pr, size / 2 * pr)
    ctx.font = 'bold 12px "IBM Plex Mono", monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#fff'
    /* cells sit on the page's glyph grid, not on the pointer */
    const W = 9, H = 13, cells = []
    const ox = -(((x % W) + W) % W), oy = -(((y % H) + H) % H)
    for (let cy = oy - Math.ceil(reach / H) * H; cy <= reach; cy += H)
        for (let cx = ox - Math.ceil(reach / W) * W; cx <= reach; cx += W) {
            const d = Math.hypot(cx, cy) / reach
            if (d <= 1 && d > 0.12) cells.push([cx, cy, d, Math.random()])
        }
    const clock = stopwatch(), MS = 420 + reach * 4
    const tick = (now) => {
        const t = clock(now) / MS
        if (t >= 1) { canvas.style.display = 'none'; return }
        b.raf = requestAnimationFrame(tick)
        ctx.clearRect(-size / 2, -size / 2, size, size)
        const front = 1 - (1 - t) ** 3
        for (const [cx, cy, d, n] of cells) {
            const near = 1 - Math.abs(d - front) / 0.26        // brightest on the wave
            const g = Math.round(near * (1 - t * t) * (0.6 + n * 0.55) * (RAMP.length - 1))
            if (g > 0) ctx.fillText(RAMP[Math.min(g, RAMP.length - 1)], cx, cy)
        }
    }
    b.raf = requestAnimationFrame(tick)
}
