import { useEffect, useRef } from 'react'
import { cursorState, TRAIL_LENGTH } from '../utils/cursorState'
import { Spring, calm } from './spring'

/*
 * The cursor. Two white bars in difference blend, so whatever they cover turns
 * into its own negative. Every expression is only a new place for the two bars:
 *
 *   rest    a small square; stretches with speed, blinks when left alone
 *   hug     becomes the link or button it is on, and leans towards the pointer
 *   label   opens into a word ("Open", "Read") on anything too big to hug; solid,
 *           so it reads over text (data-cursor-dark for things that turn light)
 *   read    a text caret over copy
 *   grab    two jaws around something you can throw; they close when you press
 *   no      a flat dash over a disabled control
 *
 * Pressing cuts it along the centre line, and it springs shut on release.
 *
 * Which one is picked by what is underneath (see `read`). Add data-cursor="Word"
 * to an element for a label; nothing else on the page needs to know about this.
 * Synthetic mousemoves (the tour's hand) are followed like real ones.
 */
const REST = 9          // half the square

function read(el) {
    const label = el?.closest?.('[data-cursor]')
    const control = el?.closest?.('a, button, [role="button"], summary')
    if (control?.disabled) return { mode: 'no' }
    if (el?.closest?.('.ft-block')) return { mode: 'grab' }
    if (control && !(label && control.contains(label))) {
        const r = control.getBoundingClientRect()
        const inline = getComputedStyle(control).display === 'inline'
        if (inline || (r.height <= 84 && r.width <= 460)) return { mode: 'hug', el: control, inline }
    }
    if (label) return { mode: 'label', text: label.dataset.cursor, dark: 'cursorDark' in label.dataset }
    if (control) return { mode: 'point' }
    if (el?.closest?.('p, dd, li')) return { mode: 'read' }
    return { mode: 'rest' }
}

export default function Cursor() {
    const rootRef = useRef(null)

    useEffect(() => {
        if (window.matchMedia('(hover: none)').matches) return
        const root = rootRef.current
        const [ink, word] = root.children
        const [barA, barB] = ink.children
        const still = calm()

        const pos = { x: new Spring(-100, 5.5, 0.16), y: new Spring(-100, 5.5, 0.16) }
        /* each bar: centre x, centre y, half width, half height */
        const bars = [0, 1].map((n) => [0, n ? 4.5 : -4.5, REST, 5].map((v) => new Spring(v, 5, 0.28)))
        const slit = new Spring(0, 7, 0.42)
        const mouse = { x: -100, y: -100 }
        let what = { mode: 'rest' }
        let pressed = false, seen = false, led = false
        let raf = 0, last = performance.now(), moved = last, nextBlink = last + 4000
        let lean = null         // { el, x, y } the button being pulled towards the pointer
        const leaving = new Set()

        const onMove = (e) => {
            mouse.x = e.clientX
            mouse.y = e.clientY
            moved = performance.now()
            led = !e.isTrusted
            if (!seen) {
                seen = true
                pos.x.set(mouse.x)
                pos.y.set(mouse.y)
                root.style.visibility = 'visible'
            }
            if (!e.isTrusted) look(document.elementFromPoint(mouse.x, mouse.y))
            if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) }
        }
        const look = (el) => {
            const now = read(el)
            if (now.mode === what.mode && now.el === what.el && now.text === what.text) return
            what = now
            if (lean && lean.el !== now.el) { leaving.add(lean); lean = null }
            if (now.mode === 'hug' && !now.inline && !still) {
                lean = [...leaving].find(l => l.el === now.el) ?? { el: now.el, x: new Spring(0, 4, 0.4), y: new Spring(0, 4, 0.4) }
                leaving.delete(lean)
            }
            if (now.mode === 'label') word.textContent = now.text
            root.classList.toggle('is-label', now.mode === 'label')
            root.classList.toggle('is-dark', Boolean(now.dark))
        }
        /* a parked mouse still gets these when the page scrolls under it; ignore
           them while the tour's hand has the cursor somewhere else */
        const onOver = (e) => { if (Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y) < 3 || !led) look(e.target) }
        const onDown = () => { pressed = true }
        const onUp = () => { pressed = false; slit.v += 60 }
        const onLeave = () => { seen = false; root.style.visibility = 'hidden' }

        const shape = (n, x, y, w, h) => { [x, y, w, h].forEach((v, i) => { bars[n][i].to = v }) }

        const tick = () => {
            raf = requestAnimationFrame(tick)
            const now = performance.now()
            const dt = Math.min(0.05, (now - last) / 1000)
            last = now

            /* ── where ── */
            let tx = mouse.x, ty = mouse.y, box = null
            if (what.mode === 'hug') {
                if (!what.el.isConnected) look(document.elementFromPoint(mouse.x, mouse.y))
                else {
                    /* a link that wraps has a box per line: take the nearest one */
                    let best = Infinity
                    for (const r of what.inline ? what.el.getClientRects() : [what.el.getBoundingClientRect()]) {
                        const d = Math.max(r.top - mouse.y, mouse.y - r.bottom, 0) + Math.max(r.left - mouse.x, mouse.x - r.right, 0)
                        if (d < best) { best = d; box = r }
                    }
                }
            }
            if (box) {
                const cx = box.left + box.width / 2, cy = box.top + box.height / 2
                const dx = mouse.x - cx, dy = mouse.y - cy
                if (lean) { lean.x.to = dx * 0.16; lean.y.to = dy * 0.2 }
                tx = cx + dx * 0.05
                ty = cy + dy * 0.08
            }
            pos.x.to = tx
            pos.y.to = ty
            if (still) { pos.x.set(tx); pos.y.set(ty) } else { pos.x.step(dt); pos.y.step(dt) }

            /* ── what shape ── */
            slit.to = pressed ? 5 : 0
            const gap = still ? 0 : Math.max(-3, slit.step(dt))
            const half = (w, h) => {        // one box, as its top and bottom halves
                const o = 0.5               // they overlap a little, so no seam shows
                shape(0, 0, -h / 2 - gap, w, h / 2 + o)
                shape(1, 0, h / 2 + gap, w, h / 2 + o)
            }
            if (box) half(box.width / 2 + (what.inline ? 5 : 2), box.height / 2 + (what.inline ? 1 : 2))
            else if (what.mode === 'label') half(word.offsetWidth / 2 + 14, 19)
            else if (what.mode === 'read') { shape(0, 0, 0, 1.25, 14 - gap); shape(1, 0, 0, 1.25, 14 - gap) }
            else if (what.mode === 'no') { shape(0, 0, 0, 12, 1.5); shape(1, 0, 0, 12, 1.5) }
            else if (what.mode === 'grab') {
                const o = pressed ? 9 : 19
                shape(0, 0, -o, 17, 2.5)
                shape(1, 0, o, 17, 2.5)
            } else if (what.mode === 'point') half(15, 15)
            else half(REST, REST)

            /* left alone, it blinks now and then */
            let lid = 1
            if (!still && what.mode === 'rest' && now - moved > 900) {
                if (now > nextBlink + 170) nextBlink = now + 1800 + Math.random() * 3200
                else if (now > nextBlink) lid = Math.max(0.08, Math.abs((now - nextBlink) / 85 - 1))
            } else nextBlink = now + 1500

            for (const [n, el] of [barA, barB].entries()) {
                const [x, y, w, h] = bars[n].map((s) => { if (still) s.set(s.to); return still ? s.x : s.step(dt) })
                el.style.transform = `translate(${x}px, ${y * lid}px) scale(${Math.max(0, w) / 50}, ${Math.max(0, h) * lid / 50})`
            }

            /* ── stretch along the way it is going ── */
            const { x, y } = { x: pos.x.x, y: pos.y.x }
            const speed = Math.hypot(pos.x.v, pos.y.v)
            const s = !still && (what.mode === 'rest' || what.mode === 'point') ? Math.min(0.75, speed / 2600) : 0
            const a = Math.atan2(pos.y.v, pos.x.v), c = Math.cos(a), k = Math.sin(a)
            const long = 1 + s, thin = 1 - s * 0.55
            root.style.transform = `translate3d(${x}px, ${y}px, 0)`
            ink.style.transform = `matrix(${long * c * c + thin * k * k}, ${(long - thin) * c * k}, ${(long - thin) * c * k}, ${long * k * k + thin * c * c}, 0, 0)`

            /* ── pull on buttons ── */
            if (lean) lean.el.style.translate = `${lean.x.step(dt)}px ${lean.y.step(dt)}px`
            for (const l of leaving) {
                l.x.to = l.y.to = 0
                l.el.style.translate = `${l.x.step(dt)}px ${l.y.step(dt)}px`
                if (Math.abs(l.x.x) + Math.abs(l.y.x) < 0.05 && Math.abs(l.x.v) + Math.abs(l.y.v) < 1) {
                    l.el.style.translate = ''
                    leaving.delete(l)
                }
            }

            /* ── shared with the reactive text ── */
            const at = cursorState.current
            if (Math.abs(x - at.x) > 0.1 || Math.abs(y - at.y) > 0.1) {
                cursorState.trail.unshift({ x: at.x, y: at.y })
                if (cursorState.trail.length > TRAIL_LENGTH) cursorState.trail.length = TRAIL_LENGTH
            }
            at.x = x
            at.y = y
            cursorState.isHovering = what.mode === 'label' || what.mode === 'hug'
        }

        window.addEventListener('mousemove', onMove, { passive: true })
        window.addEventListener('mouseover', onOver, { passive: true })
        window.addEventListener('pointerdown', onDown, { passive: true })
        window.addEventListener('pointerup', onUp, { passive: true })
        window.addEventListener('pointercancel', onUp, { passive: true })
        document.addEventListener('mouseleave', onLeave)
        return () => {
            cancelAnimationFrame(raf)
            window.removeEventListener('mousemove', onMove)
            window.removeEventListener('mouseover', onOver)
            window.removeEventListener('pointerdown', onDown)
            window.removeEventListener('pointerup', onUp)
            window.removeEventListener('pointercancel', onUp)
            document.removeEventListener('mouseleave', onLeave)
            if (lean) leaving.add(lean)
            for (const l of leaving) l.el.style.translate = ''
        }
    }, [])

    return (
        <div ref={rootRef} className="x-cursor" aria-hidden="true">
            <div className="x-cursor-ink"><i /><i /></div>
            <span className="x-cursor-word" />
        </div>
    )
}
