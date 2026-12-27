import { useEffect, useRef } from 'react'
import { cursorState } from '../utils/cursorState'

const SYMBOLS = ['O', 'X', '*', '>', '$', 'W', '#', '@', '+', '=', '▓', '░', '▒', '◆', '●']
const CELL = 18             // px
const CLUSTER = 8           // most cells lit around the pointer at once
const LIFETIME = 350        // ms a cell stays lit
const FADE = 120            // ms, matches .digital-grid-block in index.css
const EMPTY = 0.25          // share of cells without a symbol
const SCRAMBLE = 0.28       // share of symbols that keep changing
const SCRAMBLE_EVERY = 130  // ms

const symbol = () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]

/** Glyphs that light up in a grid around the pointer. A cell only exists while it is lit. */
export default function GlobalDigitalEffect() {
    const overlayRef = useRef(null)
    const isMobile =
        typeof window !== 'undefined' &&
        (window.matchMedia('(hover: none)').matches ||
            window.matchMedia('(pointer: coarse)').matches ||
            window.innerWidth < 768)

    useEffect(() => {
        if (isMobile) return
        const overlay = overlayRef.current
        const lit = new Map()       // "col,row" -> cell
        let raf = 0
        let pointer = null

        const light = (col, row, now, extra) => {
            const key = `${col},${row}`
            if (col < 0 || row < 0 || lit.has(key)) return false
            const el = document.createElement('div')
            el.className = 'digital-grid-block'
            el.style.cssText = `width:${CELL}px;height:${CELL}px;left:${col * CELL}px;top:${row * CELL}px`
            const empty = Math.random() < EMPTY
            if (!empty) el.textContent = symbol()
            overlay.appendChild(el)
            lit.set(key, {
                el,
                until: now + LIFETIME + extra,
                swapAt: !empty && Math.random() < SCRAMBLE ? now + SCRAMBLE_EVERY : Infinity,
                leaving: false,
            })
            return true
        }

        const tick = (now) => {
            raf = requestAnimationFrame(tick)
            let col = Math.floor(pointer.x / CELL), row = Math.floor(pointer.y / CELL)
            /* keep off whatever the cursor is holding, so its words stay readable */
            if (!cursorState.isHovering && light(col, row, now, 0)) {
                /* wander outwards from the pointer */
                const count = Math.floor(Math.random() * CLUSTER) + 1
                for (let i = 0; i < count; i++) {
                    const c = col + Math.floor(Math.random() * 3) - 1
                    const r = row + Math.floor(Math.random() * 3) - 1
                    if (light(c, r, now, i * 15)) { col = c; row = r }
                }
            }
            lit.forEach((cell, key) => {
                if (now > cell.until + FADE) {
                    cell.el.remove()
                    lit.delete(key)
                } else if (now > cell.until) {
                    if (!cell.leaving) { cell.leaving = true; cell.el.classList.add('is-leaving') }
                } else if (now > cell.swapAt) {
                    cell.el.textContent = symbol()
                    cell.swapAt = now + SCRAMBLE_EVERY
                }
            })
        }
        const onMove = (e) => {
            pointer = { x: e.clientX, y: e.clientY }
            if (!raf) raf = requestAnimationFrame(tick)
        }
        window.addEventListener('mousemove', onMove, { passive: true })
        return () => {
            window.removeEventListener('mousemove', onMove)
            cancelAnimationFrame(raf)
            overlay.replaceChildren()
        }
    }, [isMobile])

    if (isMobile) return null
    return <div ref={overlayRef} className="digital-grid-overlay" aria-hidden="true" />
}
