import { useEffect, useRef, useState } from 'react'
import { soundUrl } from '../utils/sounds'

const LEVEL = 0.45, UNDER_VOICE = 0.1

/* A browser lets sound start only inside a gesture it accepts, and which events
   count differs: a mouse press does, a finger landing does not (it may be the
   start of a scroll), lifting it after a tap does. So every one of these is a
   chance to start, and one that fails costs nothing. */
const CHANCES = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']

/**
 * The ambience is fetched during the intro (utils/sounds.js) and played from
 * memory; the player itself is only made on the first user gesture.
 *
 * It is on unless the visitor switches it off. isMuted says what can be heard,
 * so it only turns false once the browser has really let the sound start.
 * dataRef is updated every animation frame with no React re-renders.
 */
export function useAudioAnalyser(audioSrc) {
    const dataRef   = useRef({ bass: 0, mid: 0, treble: 0, volume: 0 })
    const playerRef = useRef(null)      // { audio, ctx, gain, analyser, bins }
    const startRef  = useRef(null)
    const wantedRef = useRef(true)
    const levelRef  = useRef(LEVEL)

    const [isMuted, setIsMuted] = useState(true)

    useEffect(() => {
        let raf = 0
        const tick = () => {
            raf = requestAnimationFrame(tick)
            if (!playerRef.current) return
            const { analyser, bins: d } = playerRef.current
            analyser.getByteFrequencyData(d)
            const avg = (lo, hi) => {
                let s = 0
                for (let i = lo; i <= hi; i++) s += d[i]
                return s / ((hi - lo + 1) * 255)
            }
            dataRef.current = {
                bass:   avg(1,  4),
                mid:    avg(5,  25),
                treble: avg(26, 60),
                volume: avg(1,  80),
            }
        }
        tick()

        const build = () => {
            const audio = new Audio(soundUrl(audioSrc))
            audio.loop = true
            const ctx = new (window.AudioContext || window.webkitAudioContext)()
            /* the level is set here because iPhones ignore audio.volume */
            const gain = ctx.createGain()
            gain.gain.value = levelRef.current
            const analyser = ctx.createAnalyser()
            analyser.fftSize = 256
            analyser.smoothingTimeConstant = 0.78
            ctx.createMediaElementSource(audio).connect(gain).connect(analyser).connect(ctx.destination)
            return { audio, ctx, gain, analyser, bins: new Uint8Array(analyser.frequencyBinCount) }
        }

        /* Call inside a gesture. Nothing may wait for an earlier try: outside a
           gesture, resume() can stay unanswered for good. */
        const start = () => {
            const player = playerRef.current ??= build()
            const { audio, ctx } = player
            Promise.all([ctx.state === 'running' || ctx.resume(), audio.paused && audio.play()]).then(() => {
                if (playerRef.current !== player) return
                if (wantedRef.current) setIsMuted(false)
                else audio.pause()
            }, () => {})
        }
        startRef.current = start

        /* also brings it back after a call or a locked screen has stopped it */
        const onChance = () => {
            const player = playerRef.current
            if (!wantedRef.current || navigator.userActivation?.isActive === false) return
            if (player && player.ctx.state === 'running' && !player.audio.paused) return
            start()
        }
        CHANCES.forEach(e => window.addEventListener(e, onChance, { passive: true }))

        return () => {
            cancelAnimationFrame(raf)
            CHANCES.forEach(e => window.removeEventListener(e, onChance))
            playerRef.current?.audio.pause()
            playerRef.current?.ctx.close()
            playerRef.current = null
            startRef.current = null
        }
    }, [audioSrc])

    /* the tour's voice and the press sounds follow the sound button */
    useEffect(() => { document.documentElement.dataset.sound = isMuted ? 'off' : 'on' }, [isMuted])

    /* step back while the tour is talking */
    useEffect(() => {
        const onDuck = (e) => {
            levelRef.current = e.detail ? UNDER_VOICE : LEVEL
            const player = playerRef.current
            player?.gain.gain.setTargetAtTime(levelRef.current, player.ctx.currentTime, 0.27)
        }
        window.addEventListener('duck', onDuck)
        return () => window.removeEventListener('duck', onDuck)
    }, [])

    const toggleMute = () => {
        wantedRef.current = isMuted
        if (isMuted) startRef.current?.()
        else {
            playerRef.current?.audio.pause()
            setIsMuted(true)
        }
    }

    return { dataRef, isMuted, toggleMute }
}
