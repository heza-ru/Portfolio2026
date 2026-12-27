/**
 * Module-level load tracker for the home page intro.
 *
 * Each task reports a 0–1 fraction; the Preloader subscribes and only
 * finishes once every task has reached 1 (or its own timeout fires).
 * Values are monotonic, so a StrictMode double-mount can't move the bar back.
 */
const tasks = {
    fonts: { weight: 1, value: 0 },   // webfonts used above the fold
    hero:  { weight: 5, value: 0 },   // three.js chunk + GLB + first rendered frame
    voice: { weight: 2, value: 0 },   // every spoken line (utils/sounds.js)
    music: { weight: 2, value: 0 },   // the ambience
}

const listeners = new Set()

export function getLoadProgress() {
    let total = 0
    let done = 0
    for (const t of Object.values(tasks)) {
        total += t.weight
        done  += t.weight * t.value
    }
    return total ? done / total : 1
}

export function reportLoad(name, value) {
    const t = tasks[name]
    if (!t) return
    const v = Math.max(t.value, Math.min(1, Number(value) || 0))
    if (v === t.value) return
    t.value = v
    const p = getLoadProgress()
    listeners.forEach((fn) => fn(p))
}

export function subscribeLoad(fn) {
    listeners.add(fn)
    return () => listeners.delete(fn)
}
