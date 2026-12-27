import { useLayoutEffect, useRef } from 'react'
import { RAMP } from '../utils/glyphs'
import { SPRING, calm } from './spring'

/** Text that turns into its next wording through the site's glyphs, while its
    box springs to the new width (unless `still`, for a parent that does that itself). Screen readers only ever get the real words. */
export default function MorphText({ children, className = '', live, still = false }) {
    const text = String(children)
    const boxRef = useRef(null)
    const inkRef = useRef(null)
    const shown = useRef(text)

    useLayoutEffect(() => {
        const box = boxRef.current, ink = inkRef.current
        const from = shown.current
        shown.current = text
        if (from === text || calm()) { ink.textContent = text; return }

        const before = box.getBoundingClientRect().width
        ink.textContent = text
        const after = box.getBoundingClientRect().width
        if (!still && Math.abs(after - before) > 1) box.animate({ width: [`${before}px`, `${after}px`] }, { duration: 560, easing: SPRING })

        const n = Math.max(from.length, text.length)
        const MS = Math.min(620, 260 + n * 14)
        const t0 = performance.now()
        let raf = 0, beat = -1
        const tick = (now) => {
            const t = Math.max(0, now - t0) / MS
            if (t >= 1) { ink.textContent = text; return }
            raf = requestAnimationFrame(tick)
            const b = Math.floor((now - t0) / 34)
            if (b === beat) return
            beat = b
            let out = ''
            for (let i = 0; i < n; i++) {
                const p = t * 1.6 - i / n * 0.6          // the change runs left to right
                if (p <= 0) out += from[i] ?? ''
                else if (p >= 1) out += text[i] ?? ''
                else out += (text[i] ?? from[i]) === ' ' ? ' ' : RAMP[1 + Math.floor(Math.random() * (RAMP.length - 1))]
            }
            ink.textContent = out
        }
        raf = requestAnimationFrame(tick)
        return () => cancelAnimationFrame(raf)
    }, [text, still])

    return (
        <span ref={boxRef} className={`x-morph ${className}`}>
            <span className="x-said" aria-live={live}>{text}</span>
            {/* left empty here on purpose: the effect above writes it */}
            <span ref={inkRef} aria-hidden="true" />
        </span>
    )
}
