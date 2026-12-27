/* Moves the page's cursor (and the light on the portrait) by sending the same
   events a hand would. The visitor's own movement always wins. */
const COARSE = () => window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768

export function createHand() {
    let x = window.innerWidth / 2, y = window.innerHeight / 2
    let theirs = 0, raf = 0
    const onReal = (e) => {
        if (!e.isTrusted) return
        theirs = performance.now()
        const p = e.touches?.[0] ?? e
        x = p.clientX
        y = p.clientY
    }
    window.addEventListener('mousemove', onReal, { passive: true })
    window.addEventListener('touchmove', onReal, { passive: true })

    const send = () => {
        if (performance.now() - theirs < 1500) return
        const at = { clientX: x, clientY: y }
        window.dispatchEvent(COARSE()
            ? Object.assign(new Event('touchmove'), { touches: [at] })
            : new MouseEvent('mousemove', at))
    }
    const stop = () => cancelAnimationFrame(raf)

    return {
        stop,
        /** Drift over the portrait. */
        wander() {
            stop()
            const t0 = performance.now()
            const sx = x, sy = y
            const tick = (now) => {
                raf = requestAnimationFrame(tick)
                const t = (now - t0) / 1000, k = Math.min(1, t / 0.9), e = k * k * (3 - 2 * k)
                const w = window.innerWidth, h = window.innerHeight, r = Math.min(w * 0.2, h * 0.2)
                const gx = w * 0.5 + Math.sin(t * 1.5) * r, gy = h * 0.42 + Math.sin(t * 2.1 + 1) * r * 0.9
                x = sx + (gx - sx) * e
                y = sy + (gy - sy) * e
                send()
            }
            raf = requestAnimationFrame(tick)
        },
        /** Go to a thing on the page and stay with it. */
        point(node) {
            stop()
            if (!node) return
            const t0 = performance.now(), sx = x, sy = y
            let next = 0
            const tick = (now) => {
                const k = Math.min(1, (now - t0) / 750), e = 1 - (1 - k) ** 4
                const r = node.getBoundingClientRect()
                x = sx + (r.left + r.width / 2 - sx) * e
                y = sy + (r.top + r.height / 2 - sy) * e - Math.sin(k * Math.PI) * 50      // an arc, not a ruler
                /* once there, only check in now and then, in case the thing moved */
                if (k < 1 || now > next) { send(); next = now + 300 }
                raf = requestAnimationFrame(tick)
            }
            raf = requestAnimationFrame(tick)
        },
        dispose() {
            stop()
            window.removeEventListener('mousemove', onReal)
            window.removeEventListener('touchmove', onReal)
        },
    }
}
