import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import { getLoadProgress, reportLoad, subscribeLoad } from '../utils/loadProgress'

/* The intro waits for everything as long as it keeps arriving. Only when nothing
   at all has come in for this long does it lift anyway; what is missing then
   simply turns up afterwards. */
const STALL_MS = 9000
/* …and never longer than this in total, however slow the connection. */
const LONGEST_WAIT_MS = 45000
/* If the lift itself gets stuck this long after the last sign of life, cut to
   the page — never leave anyone on a white screen. */
const HARD_FAILSAFE_MS = 14000

/* ─────────────────────────────────────────────────────────────────────────────
   Binary-search the largest font-size (px) where the element fits maxWidth.
   Temporarily expands the element to max-content so wrapping never interferes.
   ───────────────────────────────────────────────────────────────────────────── */
function fitToWidth(el, maxWidth) {
    if (!el || !(maxWidth > 0)) return null
    const prevWidth = el.style.width
    el.style.width = 'max-content'

    let lo = 10, hi = 1200
    while (hi - lo > 0.5) {
        const mid = (lo + hi) / 2
        el.style.fontSize = `${mid}px`
        if (el.scrollWidth <= maxWidth) lo = mid
        else hi = mid
    }

    el.style.width = prevWidth
    const size = Math.floor(lo)
    el.style.fontSize = `${size}px`
    return size
}

/* In-app WebViews often report visualViewport.width as 0 on first paint.
   Never feed that into fitToWidth or type collapses to ~10px. */
function safeViewportWidth() {
    const iw = window.innerWidth || document.documentElement.clientWidth || 375
    const vv = window.visualViewport?.width
    const w = (typeof vv === 'number' && vv > 40) ? Math.min(iw, vv) : iw
    return Math.max(280, w)
}

/* Fonts often hang forever in in-app WebViews (Luma, Instagram, etc.) when
   Google Fonts / Fontshare are blocked or deferred. Never wait unbounded. */
function fontsReadyOrTimeout(ms = 500) {
    if (!document.fonts?.ready) return Promise.resolve()
    return Promise.race([
        document.fonts.ready.catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, ms)),
    ])
}

function Layers() {
    return (
        <>
            <div className="pl-half pl-top">
                <p className="pl-text pl-nice-text">Nice to meet you</p>
            </div>
            <div className="pl-half pl-bottom">
                <p className="pl-text pl-im-text">I&apos;m</p>
            </div>
        </>
    )
}

export default function Preloader({ onComplete, onReveal }) {
    /* Keep latest callbacks without re-running the intro when parent re-renders
       (e.g. mute state flip on first touch — that was restarting the timeline
       mid-flight and dumping users mid-page in WebViews). */
    const onCompleteRef = useRef(onComplete)
    const onRevealRef   = useRef(onReveal)
    useEffect(() => {
        onCompleteRef.current = onComplete
        onRevealRef.current   = onReveal
    }, [onComplete, onReveal])

    const lineRef    = useRef(null)
    const counterRef = useRef(null)

    useEffect(() => {
        gsap.registerPlugin(CustomEase)
        CustomEase.create('hop', '.8, 0, .3, 1')

        try {
            if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
        } catch { /* ignore */ }
        window.scrollTo(0, 0)

        document.body.style.overflow = 'hidden'
        document.documentElement.classList.add('pl-active')

        const line    = lineRef.current
        const counter = counterRef.current

        let introTl
        let outroTl
        let barTween
        let cancelled    = false
        let completed    = false
        let introDone    = false
        let outroStarted = false
        let forced       = false      // asset timeout hit — stop waiting
        let hiddenDriver = null
        let onVis        = null

        /* ── Real progress → cut line + counter ──────────────────────────
           The line that later splits the screen doubles as the load bar:
           its scaleX is the fraction of real work finished (fonts, the
           three.js chunk, the GLB download, the first rendered frame, the
           voice lines and the music). */
        const bar = { v: 0 }
        const target = () => (forced ? 1 : getLoadProgress())

        const paintBar = () => {
            if (line) gsap.set(line, { scaleX: bar.v })
            if (counter) counter.textContent = String(Math.round(bar.v * 100)).padStart(3, '0')
        }

        const chaseBar = () => {
            if (cancelled || completed || outroStarted) return
            const to = target()
            barTween?.kill()
            barTween = gsap.to(bar, {
                v:        to,
                duration: 0.7,
                ease:     'power2.out',
                onUpdate: paintBar,
                onComplete: maybeOutro,
            })
        }

        const finish = () => {
            if (completed || cancelled) return
            completed = true
            cleanupListeners()
            window.scrollTo(0, 0)
            document.body.style.overflow = ''
            document.documentElement.classList.remove('pl-active')
            // One more frame after unlock so sticky / ST measure from y=0
            requestAnimationFrame(() => {
                window.scrollTo(0, 0)
                onCompleteRef.current?.()
            })
        }

        /* Split the screen only when BOTH the greeting has played and
           everything has actually loaded (or the asset timeout fired). */
        function maybeOutro() {
            if (cancelled || completed || outroStarted) return
            if (!introDone || target() < 1 || bar.v < 0.999) return
            outroStarted = true
            barTween?.kill()
            bar.v = 1
            paintBar()

            // Let the page mount its desktop overlays while the frame is still
            onRevealRef.current?.()

            outroTl = gsap.timeline({
                defaults: { ease: 'hop' },
                onComplete: () => {
                    clearTimeout(failsafe)
                    finish()
                },
            })
                .set('.pl-preloader',     { clipPath: 'polygon(0 0, 100% 0, 100% 50%, 0 50%)' }, 0.1)
                .set('.pl-split-overlay', { clipPath: 'polygon(0 50%, 100% 50%, 100% 100%, 0 100%)' }, 0.1)
                .to(counter, { opacity: 0, duration: 0.3, ease: 'power2.out' }, 0.15)
                .to(line,    { opacity: 0, duration: 0.35 }, 0.6)
                .to(
                    ['.pl-preloader', '.pl-split-overlay'],
                    { y: (i) => (i === 0 ? '-50%' : '50%'), duration: 1 },
                    0.6,
                )
        }

        let stallTimer, failsafe
        const giveUpWaiting = () => {
            forced = true
            chaseBar()
        }
        /* every bit of progress buys more time */
        const alive = () => {
            if (forced || completed || cancelled) return
            clearTimeout(stallTimer)
            clearTimeout(failsafe)
            stallTimer = setTimeout(giveUpWaiting, STALL_MS)
            failsafe = setTimeout(cutToPage, HARD_FAILSAFE_MS)
        }
        const longest = setTimeout(giveUpWaiting, LONGEST_WAIT_MS)
        const unsubscribe = subscribeLoad(() => { alive(); chaseBar() })

        /* Fonts are part of "everything": resolve when the faces in use have
           loaded. Bounded, because fonts.ready can hang in in-app WebViews. */
        fontsReadyOrTimeout(3000).then(() => reportLoad('fonts', 1))

        /* Hard failsafe — never leave users stuck on a blank white screen. */
        function cutToPage() {
            if (cancelled || completed) return
            introTl?.kill()
            outroTl?.kill()
            barTween?.kill()
            gsap.set(['.pl-preloader', '.pl-split-overlay', line, counter], {
                autoAlpha: 0,
                pointerEvents: 'none',
            })
            onRevealRef.current?.()
            finish()
        }
        alive()

        function cleanupListeners() {
            unsubscribe()
            clearTimeout(stallTimer)
            clearTimeout(longest)
            if (hiddenDriver) {
                clearInterval(hiddenDriver)
                hiddenDriver = null
            }
            if (onVis) {
                document.removeEventListener('visibilitychange', onVis)
                onVis = null
            }
        }

        ;(async () => {
            try { gsap.ticker.wake() } catch { /* older GSAP — ignore */ }

            // Make CSS-sized type visible immediately — never wait on measure.
            gsap.set('.pl-text', { visibility: 'visible', opacity: 1 })
            paintBar()
            chaseBar()

            await fontsReadyOrTimeout(500)
            if (cancelled) return

            try { gsap.ticker.wake() } catch { /* ignore */ }

            const W = safeViewportWidth() * 0.94
            const niceSize = fitToWidth(document.querySelector('.pl-preloader .pl-nice-text'), W)
            const imSize   = fitToWidth(document.querySelector('.pl-preloader .pl-im-text'),   W)

            // Only apply measured sizes when they beat the CSS clamp floor —
            // protects WebViews where measurement returns nonsense.
            if (niceSize && niceSize >= 28) {
                document.querySelectorAll('.pl-nice-text').forEach(el => {
                    el.style.fontSize = `${niceSize}px`
                })
            }
            if (imSize && imSize >= 40) {
                document.querySelectorAll('.pl-im-text').forEach(el => {
                    el.style.fontSize = `${imSize}px`
                })
            }

            if (cancelled) return

            gsap.set('.pl-preloader .pl-nice-text', { y: '140%' })
            gsap.set('.pl-preloader .pl-im-text',   { y: '140%' })
            gsap.set('.pl-split-overlay .pl-nice-text', { y: '0%' })
            gsap.set('.pl-split-overlay .pl-im-text',   { y: '20%' })

            introTl = gsap.timeline({
                defaults: { ease: 'hop' },
                onComplete: () => {
                    introDone = true
                    maybeOutro()
                },
            })
                .to('.pl-preloader .pl-nice-text', { y: '0%', duration: 1.3 }, 0.15)
                .to('.pl-preloader .pl-im-text',   { y: '20%', duration: 1.3 }, 0.38)
                // brief beat so the greeting can be read before the split
                .to({}, { duration: 0.25 })

            /* In-app WebViews often start with document.hidden=true and freeze
               rAF — GSAP never advances. Drive whichever timeline is active
               from setInterval while hidden so the intro still plays. */
            let lastTick = performance.now()
            hiddenDriver = setInterval(() => {
                if (cancelled || completed) return
                if (!document.hidden) {
                    lastTick = performance.now()
                    try { gsap.ticker.wake() } catch { /* ignore */ }
                    return
                }
                const now = performance.now()
                const dt = Math.min(0.05, (now - lastTick) / 1000)
                lastTick = now
                try {
                    const tl = outroStarted ? outroTl : introTl
                    if (tl && tl.progress() < 1) tl.time(tl.time() + dt)
                    if (!outroStarted) {
                        // rAF is frozen, so the bar tween is too — snap it
                        bar.v = target()
                        paintBar()
                        maybeOutro()
                    }
                } catch { /* ignore */ }
            }, 33)

            onVis = () => {
                if (document.hidden || cancelled || completed) return
                try { gsap.ticker.wake() } catch { /* ignore */ }
                if (introTl && !introDone && introTl.progress() < 0.05) introTl.restart(true, false)
            }
            document.addEventListener('visibilitychange', onVis)
        })()

        return () => {
            cancelled = true
            clearTimeout(failsafe)
            cleanupListeners()
            introTl?.kill()
            outroTl?.kill()
            barTween?.kill()
            document.body.style.overflow = ''
            document.documentElement.classList.remove('pl-active')
        }
    }, [])

    return (
        <>
            <div className="pl-preloader" aria-hidden="true"><Layers /></div>
            <div className="pl-split-overlay" aria-hidden="true"><Layers /></div>
            <div ref={lineRef} className="pl-cut-line" aria-hidden="true" />
            <div ref={counterRef} className="pl-counter" aria-hidden="true">000</div>
        </>
    )
}
