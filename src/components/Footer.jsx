import React, { useEffect, useRef } from 'react'
import Matter from 'matter-js'
import gsap from 'gsap'
import AsciiWaves from './AsciiWaves'
import EmailButton from './EmailButton'
import HoverChars from './HoverChars'

/* Italic every 'a' — same pattern as hero title */
function ItalicA({ children }) {
    return (
        <span className="font-instrument font-normal not-italic">
            {String(children).split('').map((ch, i) =>
                ch === 'a'
                    ? <em key={i} className="italic">{ch}</em>
                    : <React.Fragment key={i}>{ch}</React.Fragment>
            )}
        </span>
    )
}

/* ── Physics blocks — [width, height] pairs, no text ───────────────────── */
const BLOCKS_DESKTOP = [
    [220, 80], [140, 140], [300, 70],
    [260, 90], [120, 120], [340, 80],
    [200, 70], [160, 160], [110, 110],
    [80,  80], [190, 65],
]

const BLOCKS_MOBILE = [
    [130, 55], [90, 90],  [160, 50],
    [100, 70], [75, 75],  [140, 55],
    [80,  80], [110, 50],
]

const LINKS = {
    quick: [
        { label: 'Home',    href: '#hero' },
        { label: 'About',   href: '#about' },
        { label: 'Works',   href: '#works' },
        { label: 'Contact', href: '#contact' },
        { label: 'Labs',    href: '/labs/' },
        { label: 'Logs',    href: '/logs/' },
    ],
    networks: [
        { label: 'LinkedIn', href: 'https://www.linkedin.com/in/heza/' },
        { label: 'GitHub',   href: 'https://github.com/heza-ru' },
    ],
}

const isMobile = () => window.innerWidth < 768

/* Fixed physics step. Two half-steps per frame keep fast-moving / dragged
   blocks from tunnelling into each other, which read as overlapping shapes. */
const STEP_MS  = 1000 / 60
const SUBSTEPS = 2
const MAX_SPEED = 28          // px per step — caps flings so nothing escapes
const WALL = 200              // wall thickness
/* Share of the playground the blocks may cover. The block sizes are fixed
   pixel values, so on shorter / narrower screens they used to need more room
   than exists once the lid closes — and were squeezed into each other. */
const MAX_FILL = 0.4
/* Drops are scheduled in physics steps, not wall-clock time. With timers, a
   slow or janky frame let the next block spawn before the previous one had
   fallen clear — two shapes born inside each other. */
const DROP_EVERY_STEPS = 7        // ≈120 ms at 60 fps

export default function Footer({ audioDataRef }) {
    const sectionRef   = useRef(null)
    const containerRef = useRef(null)

    useEffect(() => {
        const section   = sectionRef.current
        const container = containerRef.current
        if (!section || !container) return

        /* Everything registered below is undone here on unmount. */
        const cleanups = []
        const listen = (target, type, fn, opts) => {
            target.addEventListener(type, fn, opts)
            cleanups.push(() => target.removeEventListener(type, fn, opts))
        }

        /* ── Navbar fade-out as footer enters ───────────────────────────────
           Fades the navbar to invisible as the footer scrolls into view,
           then restores it when scrolling back up.                         */
        const navbar = document.querySelector('nav')
        if (navbar) {
            const navTween = gsap.to(navbar, {
                opacity: 0,
                ease: 'none',
                scrollTrigger: {
                    trigger: section,
                    start:   'top 80%',   // start fading when footer is near
                    end:     'top 20%',   // fully gone before footer top hits
                    scrub:   true,
                    invalidateOnRefresh: true,
                },
            })
            cleanups.push(() => {
                navTween.scrollTrigger?.kill()
                navTween.kill()
                gsap.set(navbar, { clearProps: 'opacity' })
            })
        }

        const elements = Array.from(container.querySelectorAll('.ft-block'))
        /* Until a block has a physics body it has no position — keep it hidden
           instead of letting all of them pile up at the top-left corner. */
        elements.forEach((el) => { el.style.visibility = 'hidden' })

        let engine    = null
        let mouse     = null
        let mc        = null
        let walls     = []
        let items     = []        // { body, el, w, h }
        let width     = 0
        let height    = 0
        let rafId     = 0
        let running   = false
        let inView    = false
        let initiated = false
        let disposed  = false

        /* Base sizes from the markup; `scale` shrinks them to fit the container. */
        const base = elements.map((el) => ({
            el,
            w: parseInt(el.dataset.w, 10),
            h: parseInt(el.dataset.h, 10),
        }))
        const baseArea    = base.reduce((sum, b) => sum + b.w * b.h, 0)
        const baseMaxSide = Math.max(...base.map((b) => Math.min(b.w, b.h)))
        let scale = 1

        const fitScale = () => Math.min(
            1,
            Math.sqrt((MAX_FILL * width * height) / baseArea),   // total area fits
            (0.55 * height) / baseMaxSide,                        // no block taller than the box
        )

        const sizeElement = (el, w, h) => {
            el.style.width  = `${w}px`
            el.style.height = `${h}px`
        }

        /* Floor, two sides and a ceiling. The ceiling sits well above the
           visible playground: a lid flush with the top used to squeeze a
           crowded pile into itself, so now a flung block can rise, then
           simply falls back in. */
        const ceilGap = () => Math.max(height, 320)
        const buildWalls = () => {
            if (!engine) return
            if (walls.length) Matter.World.remove(engine.world, walls)
            const opt  = { isStatic: true }
            const gap  = ceilGap()
            const span = height + gap + WALL * 2
            const midY = (height - gap) / 2
            walls = [
                Matter.Bodies.rectangle(width / 2,        height + WALL / 2, width + WALL * 2, WALL, opt),
                Matter.Bodies.rectangle(-WALL / 2,        midY,              WALL, span,             opt),
                Matter.Bodies.rectangle(width + WALL / 2, midY,              WALL, span,             opt),
                Matter.Bodies.rectangle(width / 2,        -gap - WALL / 2,   width + WALL * 2, WALL, opt),
            ]
            Matter.World.add(engine.world, walls)
        }

        const paint = () => {
            for (const { body, el, w, h } of items) {
                // Draw exactly where the body is. (Clamping the element to the
                // container while the body sat elsewhere made shapes overlap.)
                el.style.transform =
                    `translate3d(${body.position.x - w / 2}px, ${body.position.y - h / 2}px, 0) rotate(${body.angle}rad)`
            }
        }

        let spawnQueue = []       // [{ el, w, h, at, col, angle, jitter }] — `at` in steps
        let stepCount  = 0
        let lastTime   = 0
        let acc        = 0

        const spawn = ({ el, w: bw, h: bh, col, angle, jitter }) => {
            const w = bw * scale
            const h = bh * scale
            sizeElement(el, w, h)
            // Distribute start X across four columns to prevent clustering,
            // and keep the whole block between the side walls.
            const colW   = width / 4
            const half   = Math.hypot(w, h) / 2
            const rawX   = colW * col + colW / 2 + jitter * colW
            const startX = Math.min(Math.max(rawX, half), Math.max(half, width - half))
            const body = Matter.Bodies.rectangle(startX, -h - 40, w, h, {
                restitution: 0.2,
                friction:    0.5,
                frictionAir: 0.03,
                density:     0.003,
                // default slop (0.05): the old 0.5 let blocks sink half a pixel
                // into each other, which the difference blend showed up as
                // dark slivers between shapes
            })
            Matter.Body.setAngle(body, angle)
            items.push({ body, el, w, h })
            Matter.World.add(engine.world, body)
            el.style.visibility = 'visible'
        }

        const step = () => {
            stepCount++
            while (spawnQueue.length && spawnQueue[0].at <= stepCount) spawn(spawnQueue.shift())

            for (let s = 0; s < SUBSTEPS; s++) {
                for (const { body, w, h } of items) {
                    // Cap speed so a hard fling can't punch through a wall or neighbour
                    const { x: vx, y: vy } = body.velocity
                    const speed = Math.hypot(vx, vy)
                    if (speed > MAX_SPEED) {
                        const k = MAX_SPEED / speed
                        Matter.Body.setVelocity(body, { x: vx * k, y: vy * k })
                    }
                    // Safety net: anything that still got out is put back inside
                    const { x, y } = body.position
                    const pad = Math.max(w, h)
                    if (x < -pad || x > width + pad || y > height + pad || y < -ceilGap() - pad || !Number.isFinite(x + y)) {
                        Matter.Body.setPosition(body, { x: width / 2, y: Math.min(height / 2, h) })
                        Matter.Body.setVelocity(body, { x: 0, y: 0 })
                        Matter.Body.setAngularVelocity(body, 0)
                    }
                }
                Matter.Engine.update(engine, STEP_MS / SUBSTEPS)
            }
        }

        const tick = (now) => {
            if (!running) return
            rafId = requestAnimationFrame(tick)

            // Real-time pacing: catch up after slow frames (max 3 steps) so the
            // blocks fall at the same speed on a 30 fps phone as on desktop.
            acc += Math.min(100, now - (lastTime || now))
            lastTime = now
            let n = 0
            while (acc >= STEP_MS && n < 3) { step(); acc -= STEP_MS; n++ }
            if (acc > STEP_MS) acc = 0
            if (n) paint()
        }

        /* The loop only runs while the footer is on screen and the tab is visible. */
        const start = () => {
            if (disposed || running || !engine || !inView || document.hidden) return
            running = true
            lastTime = 0
            acc = 0
            rafId = requestAnimationFrame(tick)
        }
        const stop = () => {
            running = false
            cancelAnimationFrame(rafId)
        }
        const releaseDrag = () => {
            if (!mc) return
            if (mouse) mouse.button = -1
            mc.constraint.bodyB = mc.constraint.pointB = null
        }

        function initPhysics() {
            if (initiated || disposed) return
            initiated = true

            const rect = container.getBoundingClientRect()
            width  = rect.width
            height = rect.height

            const mobile = isMobile()
            engine = Matter.Engine.create({
                positionIterations:   mobile ? 10 : 16,
                velocityIterations:   mobile ?  8 : 12,
                constraintIterations: mobile ?  4 :  6,
            })
            engine.gravity.x = 0
            engine.gravity.y = 1.2
            engine.timing.timeScale = 0.85   // slight slow-mo helps settle cleanly

            scale = fitScale()
            buildWalls()

            /* ── Staggered block drops — one every DROP_EVERY_STEPS steps ── */
            spawnQueue = base.map((b, i) => ({
                ...b,
                at:     1 + i * DROP_EVERY_STEPS,
                col:    i % 4,
                angle:  (Math.random() - 0.5) * Math.PI * 0.4,
                jitter: (Math.random() - 0.5) * 0.5,
            }))

            /* ── Drag ────────────────────────────────────────────────────────
               Matter.Mouse attaches wheel + touch handlers that preventDefault,
               which stopped the page scrolling whenever the pointer or a finger
               was over this area. Drop those and handle touch ourselves so a
               finger only captures the gesture when it lands on a block.       */
            mouse = Matter.Mouse.create(container)
            container.removeEventListener('wheel',      mouse.mousewheel)
            container.removeEventListener('touchmove',  mouse.mousemove)
            container.removeEventListener('touchstart', mouse.mousedown)
            container.removeEventListener('touchend',   mouse.mouseup)
            cleanups.push(() => {
                container.removeEventListener('mousemove', mouse.mousemove)
                container.removeEventListener('mousedown', mouse.mousedown)
                container.removeEventListener('mouseup',   mouse.mouseup)
            })

            mc = Matter.MouseConstraint.create(engine, {
                mouse,
                // softer spring: the block follows the pointer without being
                // rammed through its neighbours
                constraint: { stiffness: 0.2, damping: 0.1, render: { visible: false } },
            })
            Matter.World.add(engine.world, mc)

            let touchDragging = false
            listen(container, 'touchstart', (e) => {
                const t = e.changedTouches[0]
                if (!t) return
                const r = container.getBoundingClientRect()
                const point = { x: t.clientX - r.left, y: t.clientY - r.top }
                const hit = Matter.Query.point(items.map((it) => it.body), point)
                if (!hit.length) return          // not on a block → let the page scroll
                touchDragging = true
                mouse.mousedown(e)
            }, { passive: false })
            listen(container, 'touchmove', (e) => {
                if (touchDragging) mouse.mousemove(e)
            }, { passive: false })
            const endTouch = (e) => {
                if (!touchDragging) return
                touchDragging = false
                mouse.mouseup(e)
                releaseDrag()
            }
            listen(container, 'touchend',    endTouch, { passive: false })
            listen(container, 'touchcancel', endTouch, { passive: false })

            listen(container, 'mouseleave', releaseDrag)
            listen(document,  'mouseup',    releaseDrag)

            start()
        }

        /* ── Keep walls matched to the container (resize / rotation) ── */
        let resizeTimer
        const ro = new ResizeObserver(() => {
            clearTimeout(resizeTimer)
            resizeTimer = setTimeout(() => {
                if (!engine || disposed) return
                const rect = container.getBoundingClientRect()
                if (!rect.width || !rect.height) return
                if (Math.abs(rect.width - width) < 1 && Math.abs(rect.height - height) < 1) return
                const rw = rect.width / width
                const rh = rect.height / height
                width  = rect.width
                height = rect.height
                buildWalls()
                // Re-fit block sizes to the new playground
                const next = fitScale()
                const k = next / scale
                scale = next
                for (const it of items) {
                    if (Math.abs(k - 1) > 0.001) {
                        Matter.Body.scale(it.body, k, k)
                        it.w *= k
                        it.h *= k
                        sizeElement(it.el, it.w, it.h)
                    }
                    // Move every block proportionally so the layout keeps its
                    // shape (clamping each one to the new edge stacked them up)
                    const half = Math.hypot(it.w, it.h) / 2
                    const x = Math.min(Math.max(it.body.position.x * rw, half), Math.max(half, width - half))
                    const y = Math.min(it.body.position.y * rh, height - Math.min(it.w, it.h) / 2)
                    Matter.Body.setPosition(it.body, { x, y })
                    Matter.Body.setVelocity(it.body, { x: 0, y: 0 })
                }
                paint()
            }, 150)
        })
        ro.observe(container)
        cleanups.push(() => { ro.disconnect(); clearTimeout(resizeTimer) })

        /* ── Start when the footer enters the viewport; pause when it leaves ── */
        const io = new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting
            if (inView) {
                initPhysics()
                start()
            } else {
                releaseDrag()
                stop()
            }
        })
        io.observe(section)
        cleanups.push(() => io.disconnect())

        listen(document, 'visibilitychange', () => {
            if (document.hidden) { releaseDrag(); stop() }
            else start()
        })

        return () => {
            disposed = true
            stop()
            for (let i = cleanups.length - 1; i >= 0; i--) cleanups[i]()
            if (engine) {
                Matter.World.clear(engine.world, false)
                Matter.Engine.clear(engine)
            }
            items = []
            elements.forEach((el) => {
                el.style.transform = ''
                el.style.visibility = 'hidden'
            })
        }
    }, [])

    return (
        <footer ref={sectionRef} id="footer" className="ft-footer">

            {/* ── Top bar ──────────────────────────────────────────────── */}
            <div className="ft-bar">
                <div className="ft-bar-col">
                    <p className="ft-bar-label">Quick Links</p>
                    <div className="ft-bar-links">
                        {LINKS.quick.map(l => (
                            <a key={l.label} href={l.href} className="ft-bar-link">
                                <HoverChars stagger={0.025} duration={0.45}>{l.label}</HoverChars>
                            </a>
                        ))}
                    </div>
                </div>

                <div className="ft-bar-col ft-bar-col--right">
                    <p className="ft-bar-label">Networks</p>
                    <div className="ft-bar-links">
                        {LINKS.networks.map(l => (
                            <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="ft-bar-link">
                                <HoverChars stagger={0.025} duration={0.45}>{l.label}</HoverChars>
                            </a>
                        ))}
                        <EmailButton className="ft-bar-link ft-bar-email">
                            <HoverChars stagger={0.025} duration={0.45}>Email</HoverChars>
                        </EmailButton>
                    </div>
                </div>
            </div>

            {/* ── Physics playground ───────────────────────────────────── */}
            <div ref={containerRef} className="ft-physics">
                <AsciiWaves audioDataRef={audioDataRef} />
                {(isMobile() ? BLOCKS_MOBILE : BLOCKS_DESKTOP).map(([w, h], i) => (
                    <div
                        key={i}
                        className="ft-block"
                        data-w={w}
                        data-h={h}
                        style={{ width: w, height: h }}
                    />
                ))}
            </div>

            {/* ── Large name text ──────────────────────────────────────── */}
            <div className="ft-name" aria-hidden="true">
                <span className="ft-name-copy">©</span>
                <span className="ft-name-title"><ItalicA>Haider</ItalicA></span>
            </div>

        </footer>
    )
}
