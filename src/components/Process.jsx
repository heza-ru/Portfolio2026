import { useEffect, useRef, useState } from 'react'
import { useLenis } from '@studio-freight/react-lenis'
import { PROCESS } from '../data/site'
import { damp } from '../utils/damp'

const LAST = PROCESS.length - 1
const JUMP_MS = 1400
const POW = 1.6           // a click answers at once, then takes its time to settle
/* Same condition as the plain-list styles in index.css */
const PLAIN = '(prefers-reduced-motion: reduce), (max-height: 479px)'
const plain = () => window.matchMedia(PLAIN).matches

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
    const [still, setStill] = useState(plain)
    const lenis = useLenis()

    useEffect(() => {
        const query = window.matchMedia(PLAIN)
        const apply = () => setStill(query.matches)
        query.addEventListener('change', apply)
        return () => query.removeEventListener('change', apply)
    }, [])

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
        const read = (dt) => {
            const target = scrolled()
            const jump = jumpRef.current
            if (jump) {
                const t = Math.min(1, (performance.now() - jump.start) / JUMP_MS)
                if (t >= 1) { jumpRef.current = null; pos = jump.to }
                return { from: jump.from, to: jump.to, p: 1 - (1 - t) ** POW, dir: jump.dir }
            }
            pos += (target - pos) * damp(0.12, dt)
            if (Math.abs(target - pos) < 0.001) pos = target
            const from = Math.min(LAST - 1, Math.floor(pos))
            /* each step holds still before it starts to change */
            return { from, to: from + 1, p: Math.max(0, Math.min(1, (pos - from - 0.22) / 0.56)) }
        }
        const frame = (ms) => {
            raf = requestAnimationFrame(frame)
            scene.frame(ms / 1000)
        }
        const track = (dt) => {
            const s = read(dt)
            nowRef.current = s
            setActive(s.dir || s.p >= 0.5 ? s.to : s.from)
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
        /* pick the change up wherever it is, so a second click never snaps */
        const now = nowRef.current
        const dir = now.dir ?? 1
        const back = now.p < 0.5 ? i === now.from : i !== now.to
        const from = back ? now.to : now.p < 0.5 || i === now.to ? now.from : now.to
        const moving = now.p > 0 && now.p < 1
        const here = now.p < 0.5 ? now.from : now.to
        const p = !moving ? 0 : back ? 1 - now.p : now.p
        const root = rootRef.current
        const y = root.getBoundingClientRect().top + window.scrollY + (root.offsetHeight - window.innerHeight) * i / LAST
        if (liveRef.current && (moving || i !== here)) {
            jumpRef.current = {
                from: moving ? from : here,
                to: i,
                dir: moving ? (back ? -dir : dir) : Math.sign(i - here),
                start: performance.now() - (1 - (1 - p) ** (1 / POW)) * JUMP_MS,
            }
        }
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
