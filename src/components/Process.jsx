import { useEffect, useRef, useState } from 'react'
import { useLenis } from '@studio-freight/react-lenis'
import { PROCESS } from '../data/site'

const LAST = PROCESS.length - 1
const JUMP_MS = 1500
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Four steps, four chrome props. Scrolling plays the changes; clicking a step
 * plays one change straight to it and moves the page there underneath.
 */
export default function Process() {
    const rootRef = useRef(null)
    const canvasRef = useRef(null)
    const hudRef = useRef(null)
    const jumpRef = useRef(null)
    const nowRef = useRef({ from: 0, to: 0, p: 0 })
    const liveRef = useRef(false)           // is the 3D scene running?
    const [active, setActive] = useState(0)
    const [still] = useState(calm)          // CSS shows a plain list instead
    const lenis = useLenis()

    useEffect(() => {
        if (still) return
        const root = rootRef.current
        const canvas = canvasRef.current
        let scene = null, raf = 0, visible = false, disposed = false, started = false
        let pos = 0

        const scrolled = () => {
            const box = root.getBoundingClientRect()
            return Math.max(0, Math.min(1, -box.top / (box.height - window.innerHeight))) * LAST
        }
        /* without the scene, the text alone follows the scroll */
        const follow = () => setActive(Math.round(scrolled()))
        /* Where are we: mid-jump, or wherever the scroll says */
        const read = () => {
            const target = scrolled()
            const jump = jumpRef.current
            if (jump) {
                const p = Math.min(1, (performance.now() - jump.start) / JUMP_MS)
                if (p >= 1) { jumpRef.current = null; pos = jump.to }
                return { from: jump.from, to: jump.to, p }
            }
            pos += (target - pos) * 0.12
            if (Math.abs(target - pos) < 0.001) pos = target
            const from = Math.min(LAST - 1, Math.floor(pos))
            /* each step holds still before it starts to change */
            return { from, to: from + 1, p: Math.max(0, Math.min(1, (pos - from - 0.22) / 0.56)) }
        }
        const frame = (ms) => {
            raf = requestAnimationFrame(frame)
            scene.frame(ms / 1000)
        }
        const track = () => {
            const s = read()
            nowRef.current = s
            setActive(s.p < 0.5 ? s.from : s.to)
            return s
        }
        const sync = () => {
            cancelAnimationFrame(raf)
            if (scene && visible && !document.hidden) raf = requestAnimationFrame(frame)
        }
        const start = async () => {
            if (started) return
            started = true
            try {
                const { createProcessScene } = await import('./process/scene')
                const s = await createProcessScene(canvas, hudRef.current, track)
                if (disposed) return s.dispose()
                scene = s
                liveRef.current = true
                sync()
            } catch (err) {
                console.error('Process scene failed to start', err)     // the text still works
                window.addEventListener('scroll', follow, { passive: true })
                follow()
            }
        }

        const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { start(); near.disconnect() } }, { rootMargin: '150% 0px' })
        near.observe(root)
        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync() })
        io.observe(root)
        const ro = new ResizeObserver(() => scene?.resize())
        ro.observe(canvas)
        const onMove = (e) => {
            if (e.pointerType === 'touch') return
            scene?.point(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5)
        }
        root.addEventListener('pointermove', onMove, { passive: true })
        document.addEventListener('visibilitychange', sync)
        return () => {
            disposed = true
            cancelAnimationFrame(raf)
            near.disconnect()
            io.disconnect()
            ro.disconnect()
            root.removeEventListener('pointermove', onMove)
            window.removeEventListener('scroll', follow)
            document.removeEventListener('visibilitychange', sync)
            liveRef.current = false
            scene?.dispose()
        }
    }, [still])

    const goTo = (i) => {
        const { from, to, p } = nowRef.current
        const here = p < 0.5 ? from : to
        const root = rootRef.current
        const y = root.getBoundingClientRect().top + window.scrollY + (root.offsetHeight - window.innerHeight) * i / LAST
        if (liveRef.current && i !== here) jumpRef.current = { from: here, to: i, start: performance.now() }
        /* the stage is stuck in place, so this move can't be seen */
        if (lenis) lenis.scrollTo(y, { immediate: true, force: true })
        else window.scrollTo(0, y)
    }

    return (
        <section ref={rootRef} id="process" className="process">
            <div className="process-stage">
                <div className="process-text">
                    <h2 className="process-title">How I work</h2>
                    <ol className="process-steps">
                        {PROCESS.map((s, i) => (
                            <li key={s.name} className={i === active ? 'is-active' : ''}>
                                <h3>
                                    {still ? s.name : (
                                        <button type="button" aria-current={i === active ? 'step' : undefined} onClick={() => goTo(i)}>{s.name}</button>
                                    )}
                                </h3>
                                <div className="process-more"><p>{s.text}</p></div>
                            </li>
                        ))}
                    </ol>
                </div>
                <div className="process-view" aria-hidden="true">
                    <canvas ref={canvasRef} />
                    <canvas ref={hudRef} />
                </div>
            </div>
        </section>
    )
}
