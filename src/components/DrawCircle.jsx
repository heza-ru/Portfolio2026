import { useEffect, useRef, useState } from 'react'
import { RAMP } from '../utils/glyphs'
import { scoreCircle } from '../utils/circleScore'

const CELL = 14
const BEST_KEY = 'circle-best'
const readBest = () => { try { return Number(localStorage.getItem(BEST_KEY)) || 0 } catch { return 0 } }

const verdict = s =>
    s >= 95 ? 'Are you a compass?'
        : s >= 85 ? 'That is a very good circle.'
            : s >= 70 ? 'Round enough to roll.'
                : s >= 45 ? 'More of a potato. Go again.'
                    : 'Bold. Not a circle, but bold.'

/** A small playable cut of Cirkle. The stroke lands as glyphs on a grid. */
export default function DrawCircle() {
    const canvasRef = useRef(null)
    const [result, setResult] = useState(null)
    const [best, setBest] = useState(readBest)
    const [drawing, setDrawing] = useState(false)

    useEffect(() => {
        const canvas = canvasRef.current
        const ctx = canvas.getContext('2d')
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        let ink = new Map()         // "col,row" -> { col, row, v, target }
        let points = []
        let pointerId = null
        let raf = 0

        const resize = () => {
            const pr = Math.min(window.devicePixelRatio, 2)
            canvas.width = Math.round(canvas.clientWidth * pr)
            canvas.height = Math.round(canvas.clientHeight * pr)
            ctx.setTransform(pr, 0, 0, pr, 0, 0)
            ink.clear()
            paint()
        }

        const paint = () => {
            ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight)
            ctx.font = `bold ${CELL}px "IBM Plex Mono", monospace`
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            let moving = false
            ink.forEach((c) => {
                const d = c.target - c.v
                if (Math.abs(d) > 0.01 && !still) { c.v += d * 0.12; moving = true } else c.v = c.target
                ctx.globalAlpha = 0.35 + 0.65 * c.v
                ctx.fillStyle = '#F0EDE8'
                ctx.fillText(RAMP[Math.max(1, Math.round(c.v * (RAMP.length - 1)))], (c.col + 0.5) * CELL, (c.row + 0.5) * CELL)
            })
            ctx.globalAlpha = 1
            raf = moving || pointerId !== null ? requestAnimationFrame(paint) : 0
        }
        const wake = () => { if (!raf) raf = requestAnimationFrame(paint) }

        const stamp = (x, y, v, target) => {
            const col = Math.floor(x / CELL), row = Math.floor(y / CELL)
            const key = `${col},${row}`
            const c = ink.get(key)
            if (c) c.target = Math.max(c.target, target)
            else ink.set(key, { col, row, v, target })
        }
        const at = (e) => {
            const box = canvas.getBoundingClientRect()
            return [e.clientX - box.left, e.clientY - box.top]
        }

        const down = (e) => {
            if (pointerId !== null || e.button) return
            pointerId = e.pointerId
            canvas.setPointerCapture(pointerId)
            ink = new Map()
            points = [at(e)]
            setResult(null)
            setDrawing(true)
            wake()
        }
        const move = (e) => {
            if (e.pointerId !== pointerId) return
            const list = e.getCoalescedEvents?.() ?? []
            for (const ev of list.length ? list : [e]) {
                const p = at(ev), q = points[points.length - 1]
                const d = Math.hypot(p[0] - q[0], p[1] - q[1])
                if (d < 2) continue
                for (let s = 0; s <= d; s += CELL / 2) stamp(q[0] + (p[0] - q[0]) * s / d, q[1] + (p[1] - q[1]) * s / d, 1, 0.75)
                points.push(p)
            }
        }
        const up = (e) => {
            if (e.pointerId !== pointerId) return
            pointerId = null
            setDrawing(false)
            const res = scoreCircle(points)
            if (!res || res.r < 45) {
                setResult({ small: true })
                return wake()
            }
            /* the circle you were going for, in faint glyphs */
            for (let a = 0; a < 360; a += 2) {
                stamp(res.cx + res.r * Math.cos(a * Math.PI / 180), res.cy + res.r * Math.sin(a * Math.PI / 180), 0, 0.2)
            }
            setResult(res)
            setBest((b) => {
                const next = Math.max(b, res.score)
                try { localStorage.setItem(BEST_KEY, String(next)) } catch { /* private mode */ }
                return next
            })
            wake()
            window.dispatchEvent(new Event('circle-drawn'))
        }

        const ro = new ResizeObserver(resize)
        ro.observe(canvas)
        canvas.addEventListener('pointerdown', down)
        canvas.addEventListener('pointermove', move)
        canvas.addEventListener('pointerup', up)
        canvas.addEventListener('pointercancel', up)
        return () => {
            cancelAnimationFrame(raf)
            ro.disconnect()
            canvas.removeEventListener('pointerdown', down)
            canvas.removeEventListener('pointermove', move)
            canvas.removeEventListener('pointerup', up)
            canvas.removeEventListener('pointercancel', up)
        }
    }, [])

    const scored = result && !result.small

    return (
        <section id="play" className="play">
            <div className="play-pad">
                <canvas ref={canvasRef} className="play-canvas" role="img" aria-label="Drawing area. Draw a circle with a mouse or finger to get a score." />
                <div className="play-read" aria-live="polite" style={{ opacity: drawing ? 0 : 1 }}>
                    {scored ? (
                        <>
                            <p className="play-score">{result.score}%</p>
                            <p>{verdict(result.score)}</p>
                        </>
                    ) : (
                        <>
                            <h2 className="play-title">Draw a circle</h2>
                            <p>{result?.small ? 'Too small to judge. Go bigger.' : 'One stroke, freehand. I’ll score it.'}</p>
                        </>
                    )}
                </div>
            </div>
            <p className="play-note">
                {best > 0 && <span>Your best is {best}%. </span>}
                This is a small cut of{' '}
                <a href="https://github.com/heza-ru/cirkle" target="_blank" rel="noopener noreferrer">Cirkle</a>, a game I built with Deno and MongoDB.
            </p>
        </section>
    )
}
