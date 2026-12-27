/* Where things are on the page, and how to get there. */
const TIGHT = new Set(['recognition', 'play', 'logs'])      // these open straight on their heading
const el = (id) => document.getElementById(id)
const top = (node) => node.getBoundingClientRect().top + window.scrollY

export function topOf(id) {
    const node = el(id)
    return node ? Math.round(top(node)) - (TIGHT.has(id) ? 40 : 0) : 0
}

const sticky = (node) => node && getComputedStyle(node).position === 'sticky'

export function whereIs([id, step]) {
    const vh = window.innerHeight
    if (id === 'contact') return document.documentElement.scrollHeight - vh
    if (id === 'about' && step) return top(el(id)) + (el(id).offsetHeight - vh) * 0.6     // the letters regrouped
    if (id === 'process' && step !== undefined) {
        const root = el('process')
        if (sticky(root.querySelector('.process-stage'))) return top(root) + (root.offsetHeight - vh) * step / 3
        return top(root.querySelectorAll('.process-steps > li')[step]) - 96
    }
    if (id === 'works' && step !== undefined) {
        const track = el('works').querySelector('.works-track')
        const items = track.querySelectorAll('.works-item')
        if (sticky(track.querySelector('.works-stage'))) return top(track) + (track.offsetHeight - vh) * (step + 0.5) / items.length
        return top(items[step]) - 96
    }
    return topOf(id)
}

/** What the hand points at while a cue is spoken. */
export function whatIs([id, step]) {
    if (id === 'process') return el('process').querySelectorAll('.process-steps button')[step]
    if (id === 'works') return el('works').querySelectorAll('.works-index button')[step]
    if (id === 'logs') return document.querySelector('.home-logs-name')
    if (id === 'contact') return document.querySelector('.ft-bar-email')
    return null
}
