import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react'
import { ReactLenis, useLenis } from '@studio-freight/react-lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/*
 * Central GSAP performance config (set once at app root):
 *
 * lagSmoothing(500, 33) — if a frame takes longer than 500 ms (e.g. tab
 * was hidden), cap the delta to 33 ms instead of trying to "catch up".
 * Prevents a jarring multi-second animation jump after returning to the tab.
 *
 * ScrollTrigger.config:
 *   limitCallbacks   — skip redundant start/end callbacks when scrubbing fast
 *   ignoreMobileResize — don't refresh all ScrollTriggers on the ~150 ms
 *                        address-bar resize that fires on iOS scroll
 */
gsap.ticker.lagSmoothing(500, 33)
ScrollTrigger.config({
    limitCallbacks: true,
    ignoreMobileResize: true,
})
import Cursor from './expression/Cursor'
import Hero from './components/Hero'
import { useAudioAnalyser } from './hooks/useAudioAnalyser'
import { MUSIC, loadSounds } from './utils/sounds'
import { installAsides } from './utils/asides'
import WhoIAm from './components/WhoIAm'
import Process from './components/Process'
import Works from './components/Works'
import Recognition from './components/Recognition'
import ClaimForm from './components/ClaimForm'
import LatestLogs from './components/LatestLogs'
import Block from './components/block/Block'
import LazyFooter from './components/LazyFooter'
import ScrollProgressBar from './components/ScrollProgressBar'
import Preloader from './components/Preloader'
import IdleOverlay from './components/IdleOverlay'

/* The intro waits for the voice and the music, so they start with everything else. */
loadSounds()

/* Detected once at module load — avoids re-checking on every render. */
const IS_MOBILE = typeof window !== 'undefined' && (
    window.innerWidth < 768 ||
    window.matchMedia('(pointer: coarse)').matches
)

/* Sync Lenis ticks with ScrollTrigger — only needed inside ReactLenis tree. */
function LenisScrollTriggerSync() {
    useLenis(ScrollTrigger.update)
    return null
}

/* Grain + glyph grid: desktop-only chunk. Phones never download it; on
   desktop the fetch starts now and the layers mount as the intro lifts
   (they sit under the preloader until then, so nothing changes visually). */
const desktopFxImport = IS_MOBILE ? null : import('./components/DesktopFx')
const DesktopFx = desktopFxImport
    ? lazy(() => desktopFxImport.catch(() => ({ default: () => null })))
    : null

function App() {
    const [loaded, setLoaded] = useState(false)
    const [revealing, setRevealing] = useState(false)
    const handleReveal = useCallback(() => setRevealing(true), [])
    const { dataRef: audioDataRef, isMuted, toggleMute } = useAudioAnalyser(MUSIC)

    /* Stable — inline arrow recreated every mute-state render and used to
       restart the Preloader effect (broke WebView intro + left users mid-page). */
    const handlePreloaderComplete = useCallback(() => {
        window.scrollTo(0, 0)
        setLoaded(true)
    }, [])

    /* After the intro, pin to top then remeasure — mobile dvh + ST pins
       otherwise leave the roles section stuck at the top of the viewport. */
    useEffect(() => {
        if (!loaded) return
        window.scrollTo(0, 0)
        const soft = requestAnimationFrame(() => {
            window.scrollTo(0, 0)
            ScrollTrigger.refresh()
        })
        const hard = setTimeout(() => {
            window.scrollTo(0, 0)
            ScrollTrigger.refresh()
        }, 220)
        return () => {
            cancelAnimationFrame(soft)
            clearTimeout(hard)
        }
    }, [loaded])

    useEffect(() => (loaded ? installAsides() : undefined), [loaded])

    const page = (
        <div className="min-h-screen text-[#F0EDE8] bg-[#0A0A0A] font-body relative">
            {/* Heavy fixed overlays — skipped on mobile to save GPU/CPU */}
            {DesktopFx && (revealing || loaded) && (
                <Suspense fallback={null}><DesktopFx /></Suspense>
            )}
            <Cursor />

            <ScrollProgressBar />
            <IdleOverlay isReady={loaded} />
            <Block isReady={loaded} isMuted={isMuted} toggleMute={toggleMute} />

            <main id="main-content" className="relative z-10" style={{ backgroundColor: '#0A0A0A' }}>
                <Hero isLoaded={loaded} audioDataRef={audioDataRef} />
                <WhoIAm isReady={loaded} />
                <Works />
                <Recognition />
                <Process />
                <ClaimForm />
                <LatestLogs />
                <LazyFooter audioDataRef={audioDataRef} />
            </main>
        </div>
    )

    return (
        <>
            <a
                href="#main-content"
                className="skip-to-main"
            >
                Skip to main content
            </a>

            {/* Preloader sits outside Lenis so scroll is locked during the animation */}
            {!loaded && <Preloader onComplete={handlePreloaderComplete} onReveal={handleReveal} />}

            {/*
             * Mobile: native scroll only. Wrapping in ReactLenis (even with
             * smoothWheel off) still applies a transform ancestor that breaks
             * position:sticky — which reverses the WhoIAm black cover-card
             * effect (hero stays on top instead of being covered).
             */}
            {IS_MOBILE ? page : (
                <ReactLenis
                    root
                    options={{
                        smoothWheel: true,
                        duration:    1.2,
                        smoothTouch: false,
                        syncTouch:   false,
                    }}
                >
                    <LenisScrollTriggerSync />
                    {page}
                </ReactLenis>
            )}
        </>
    )
}

export default App
