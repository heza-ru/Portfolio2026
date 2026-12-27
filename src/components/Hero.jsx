import React, { useRef, useEffect, lazy, Suspense } from 'react'
import { useScroll, useTransform, motion } from 'framer-motion'
import { reportLoad } from '../utils/loadProgress'
import { ROLE } from '../data/site'

/* three.js (~130 KB gzip) lives in its own chunk so the intro can paint
   before it is parsed. The import starts at module load — in parallel with
   the GLB preload — and the Preloader waits for it via loadProgress. */
const heroModelImport = import('./HeroModel')
heroModelImport.then(
    () => reportLoad('hero', 0.3),
    () => reportLoad('hero', 1),          // chunk failed — don't hold the intro
)
const HeroModel = lazy(() => heroModelImport.catch(() => ({ default: () => null })))

function ItalicAName({ children, className = '' }) {
    return (
        <span className={`font-instrument font-normal not-italic ${className}`}>
            {String(children).split('').map((char, i) =>
                char === 'a'
                    ? <em key={i} className="italic">{char}</em>
                    : <React.Fragment key={i}>{char}</React.Fragment>
            )}
        </span>
    )
}

/* Binary-search font size so el fills targetWidth on one line */
function fitToWidth(el, targetWidth) {
    const prev = el.style.whiteSpace
    el.style.whiteSpace = 'nowrap'
    let lo = 10, hi = 400
    for (let i = 0; i < 22; i++) {
        const mid = (lo + hi) / 2
        el.style.fontSize = `${mid}px`
        el.scrollWidth <= targetWidth ? (lo = mid) : (hi = mid)
    }
    el.style.whiteSpace = prev
    return lo
}

export default function Hero({ isLoaded, audioDataRef }) {
    // scrollWrapper is 200vh tall — gives scroll distance while the inner
    // section is pinned. useScroll tracks this wrapper so scrollYProgress
    // goes 0→1 over the full 100vh of "extra" scroll room.
    const scrollWrapper = useRef(null)
    const mohammadRef   = useRef(null)
    const haiderRef     = useRef(null)

    const { scrollYProgress } = useScroll({
        target: scrollWrapper,
        offset: ['start start', 'end end'],
    })

    const yTextBack  = useTransform(scrollYProgress, [0, 0.6], ['0%', '12%'])
    const yTextFront = useTransform(scrollYProgress, [0, 0.6], ['0%', '-8%'])
    const textOpacity = useTransform(scrollYProgress, [0, 0.35, 0.6], [1, 0.4, 0])

    /* ── Mobile-only: fit each name to fill the viewport width ── */
    useEffect(() => {
        let cancelled = false

        function sizeNames() {
            const isMobile = window.innerWidth < 768
            const m = mohammadRef.current
            const h = haiderRef.current
            if (!m || !h) return

            if (isMobile) {
                const vw = Math.min(window.innerWidth, window.visualViewport?.width || window.innerWidth) * 0.88
                const apply = () => {
                    if (cancelled) return
                    fitToWidth(m, vw)
                    fitToWidth(h, vw)
                }
                // Don't hang forever if fonts.ready never resolves in WebViews
                const fonts = document.fonts?.ready
                if (fonts) {
                    Promise.race([
                        fonts.catch(() => {}),
                        new Promise((r) => setTimeout(r, 800)),
                    ]).then(apply)
                } else {
                    apply()
                }
            } else {
                m.style.fontSize = ''
                h.style.fontSize = ''
            }
        }

        sizeNames()
        window.addEventListener('resize', sizeNames, { passive: true })
        return () => {
            cancelled = true
            window.removeEventListener('resize', sizeNames)
        }
    }, [])

    return (
        <>
            {/* Tall wrapper gives scroll distance while the inner section stays pinned */}
            <div ref={scrollWrapper} id="hero" className="relative z-0 h-[200dvh] md:h-[200vh]">
                <section className="hero-sticky sticky top-0 z-0 h-[100dvh] w-full overflow-hidden flex items-center justify-center bg-[#0A0A0A]">

                    {/* ── Back name: Mohammad ── */}
                    <motion.div
                        style={{ y: yTextBack, opacity: textOpacity }}
                        className="hero-first absolute z-[5] left-[5%] md:left-[8%] top-[18%] md:top-[30%] pointer-events-none mix-blend-difference max-w-[90vw] overflow-hidden"
                    >
                        <motion.h1
                            initial={{ x: '-40%', opacity: 0 }}
                            animate={isLoaded ? { x: '0%', opacity: 1 } : {}}
                            transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
                            ref={mohammadRef}
                            className="text-[clamp(2.6rem,13vw,14rem)] leading-[0.9] text-white select-none"
                        >
                            <ItalicAName>Mohammad</ItalicAName>
                            {/* One h1 for the full name; the visible "Haider" below is a separate layer */}
                            <span className="sr-only"> Haider</span>
                        </motion.h1>
                        <motion.p
                            initial={{ y: '110%' }}
                            animate={isLoaded ? { y: '0%' } : {}}
                            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.9 }}
                            className="hero-role"
                        >
                            {ROLE[0]} <span>{ROLE[1]}</span>
                        </motion.p>
                    </motion.div>

                    {/* ── 3D model ── */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={isLoaded ? { opacity: 1 } : {}}
                        transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
                        className="absolute inset-0 z-[1] pointer-events-none"
                        style={{ touchAction: 'pan-y' }}
                    >
                        <Suspense fallback={null}>
                            <HeroModel audioDataRef={audioDataRef} scrollProgress={scrollYProgress} />
                        </Suspense>
                    </motion.div>

                    {/* ── Front name: Haider ── */}
                    <motion.div
                        style={{ y: yTextFront, opacity: textOpacity }}
                        className="absolute z-[15] right-[5%] md:right-[8%] top-[62%] md:top-[50%] pointer-events-none mix-blend-difference max-w-[90vw] overflow-hidden"
                    >
                        <motion.div
                            aria-hidden="true"
                            initial={{ x: '40%', opacity: 0 }}
                            animate={isLoaded ? { x: '0%', opacity: 1 } : {}}
                            transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
                            ref={haiderRef}
                            className="text-[clamp(2.6rem,13vw,14rem)] leading-[0.9] text-white select-none text-right"
                        >
                            <ItalicAName>Haider</ItalicAName>
                        </motion.div>
                    </motion.div>

                </section>
            </div>
        </>
    )
}
