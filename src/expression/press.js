import { burst } from './burst'
import { SPRING, calm } from './spring'

/* Every press on the page is felt, without any component asking for it: the
   thing you press gives way and springs back, glyphs ring out from the point,
   the phone taps back, and there is a small knock when the site's sound is on. */
const PRESSABLE = 'a, button, [role="button"], summary'
let ctx = null

function knock(freq, gain) {
    if (document.documentElement.dataset.sound !== 'on') return
    try {
        ctx ??= new (window.AudioContext || window.webkitAudioContext)()
        const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime
        o.type = 'triangle'
        o.frequency.setValueAtTime(freq, t)
        o.frequency.exponentialRampToValueAtTime(freq / 2.5, t + 0.05)
        g.gain.setValueAtTime(gain, t)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07)
        o.connect(g).connect(ctx.destination)
        o.start(t)
        o.stop(t + 0.08)
    } catch { /* no audio here, the rest still works */ }
}

const depth = (el) => (el.offsetWidth > 420 || el.offsetHeight > 160 ? 0.985 : 0.92)

export function installPress() {
    let held = null         // { el, anim, depth }
    const hold = (el) => {
        if (!el || el.disabled || calm()) return
        const d = depth(el)
        held = { el, d, anim: el.animate({ scale: ['1', String(d)] }, { duration: 90, easing: 'ease-out', fill: 'forwards' }) }
    }
    const release = () => {
        if (!held) return
        const { el, d, anim } = held
        held = null
        el.animate({ scale: [String(d), '1'] }, { duration: 620, easing: SPRING })
        anim.cancel()
    }
    const ring = (x, y, el) => {
        burst(x, y, el ? 84 : 42)
        if (el) knock(190, 0.05)
    }

    const down = (e) => {
        if (e.button || !e.isPrimary) return
        const el = e.target.closest?.(PRESSABLE)
        hold(el)
        /* a finger going down may be the start of a scroll, so touch rings on click */
        if (e.pointerType === 'mouse') ring(e.clientX, e.clientY, el)
    }
    const up = (e) => {
        if (e.type === 'pointerup' && held && e.pointerType === 'mouse') knock(320, 0.025)
        release()
    }
    const click = (e) => {
        const el = e.target.closest?.(PRESSABLE)
        if (e.detail === 0) {           // keyboard: ring from the middle of the control
            if (!el || !e.isTrusted) return
            const r = el.getBoundingClientRect()
            hold(el)
            release()
            ring(r.left + r.width / 2, r.top + r.height / 2, el)
        } else if (e.pointerType !== 'mouse' && window.matchMedia('(pointer: coarse)').matches) {
            ring(e.clientX, e.clientY, el)
            if (el) navigator.vibrate?.(8)
        }
    }
    const opts = { passive: true, capture: true }
    window.addEventListener('pointerdown', down, opts)
    window.addEventListener('pointerup', up, opts)
    window.addEventListener('pointercancel', up, opts)
    window.addEventListener('dragstart', up, opts)
    window.addEventListener('blur', up)
    window.addEventListener('click', click, opts)
}
