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

/* Fonts often hang forever in in-app WebViews (Luma, Instagram, etc.) when
   Google Fonts / Fontshare are blocked or deferred. Never wait unbounded. */
function fontsReadyOrTimeout(ms = 500) {
    if (!document.fonts?.ready) return Promise.resolve()
    return Promise.race([
        document.fonts.ready.catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, ms)),
    ])
}

/** Runs the intro that index.html already shows: fills the bar, then lifts it. */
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

    useEffect(() => {
        gsap.registerPlugin(CustomEase)
        CustomEase.create('hop', '.8, 0, .3, 1')

        try {
            if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
        } catch { /* ignore */ }
        window.scrollTo(0, 0)

        document.body.style.overflow = 'hidden'
        document.documentElement.classList.add('pl-active')

        const intro   = document.getElementById('intro')
        const line    = intro?.querySelector('.pl-cut-line')
        const counter = intro?.querySelector('.pl-counter')

        let outroTl
        let barTween
        let cancelled    = false
        let completed    = false
        let introDone    = false
        let outroStarted = false
        let forced       = false      // asset timeout hit — stop waiting
        let hiddenDriver = null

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
            intro?.remove()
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
        }

        try { gsap.ticker.wake() } catch { /* older GSAP — ignore */ }
        paintBar()
        chaseBar()

        /* The greeting rises on its own (CSS in index.html), often before this has
           run. Bounded, because a hidden WebView never plays it. */
        const rising = [...(intro?.querySelectorAll('.pl-preloader .pl-text') ?? [])].flatMap((el) => el.getAnimations?.() ?? [])
        const greeted = Promise.race([
            Promise.allSettled(rising.map((a) => a.finished)),
            new Promise((resolve) => setTimeout(resolve, 2500)),
        ])
        // brief beat so the greeting can be read before the split
        greeted.then(() => setTimeout(() => {
            introDone = true
            maybeOutro()
        }, 250))

        /* In-app WebViews often start with document.hidden=true and freeze
           rAF — GSAP never advances. Drive the bar and the lift from
           setInterval while hidden. */
        let lastTick = performance.now()
        hiddenDriver = setInterval(() => {
            if (cancelled || completed) return
            const now = performance.now()
            const dt = Math.min(0.05, (now - lastTick) / 1000)
            lastTick = now
            try {
                if (!document.hidden) return void gsap.ticker.wake()
                if (outroStarted) {
                    if (outroTl && outroTl.progress() < 1) outroTl.time(outroTl.time() + dt)
                    return
                }
                // rAF is frozen, so the bar tween is too — snap it
                bar.v = target()
                paintBar()
                maybeOutro()
            } catch { /* ignore */ }
        }, 33)

        return () => {
            cancelled = true
            clearTimeout(failsafe)
            cleanupListeners()
            outroTl?.kill()
            barTween?.kill()
            document.body.style.overflow = ''
            document.documentElement.classList.remove('pl-active')
        }
    }, [])

    return null
}
