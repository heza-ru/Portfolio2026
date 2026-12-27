import timings from '../data/tourVoice.json'
import { reportLoad } from './loadProgress'

/* Everything the page can be heard doing, fetched while the intro plays. The
   files are kept in memory, so a line starts the moment it is asked for. */
export const MUSIC = '/ambience.mp3'
export const lineUrl = (id) => `/tour/${id}.mp3?v=${timings[id].a}`

const held = new Map()
/** The copy in memory, or the address itself if it has not arrived. */
export const soundUrl = (url) => held.get(url) ?? url

async function hold(url, onPart) {
    /* the greeting, the scripts and the portrait go first */
    const res = await fetch(url, { priority: 'low' })
    if (!res.ok) throw new Error(`${res.status} ${url}`)
    const size = Number(res.headers.get('content-length'))
    const parts = []
    let got = 0
    for (const reader = res.body.getReader(); ;) {
        const { done, value } = await reader.read()
        if (done) break
        parts.push(value)
        got += value.length
        if (size) onPart?.(Math.min(0.99, got / size))
    }
    held.set(url, URL.createObjectURL(new Blob(parts, { type: 'audio/mpeg' })))
}

let started = false
/** Reports to the intro as it goes. A file that fails is not worth holding the
    page for: it is fetched again when it is needed, or the line stays silent. */
export function loadSounds() {
    if (started) return
    started = true
    let shown = 0
    hold(MUSIC, (v) => { if (v - shown > 0.04) reportLoad('music', shown = v) })
        .catch(() => {})
        .then(() => reportLoad('music', 1))

    const ids = Object.keys(timings)
    let done = 0
    if (!ids.length) reportLoad('voice', 1)
    ids.forEach(id => hold(lineUrl(id)).catch(() => {}).then(() => reportLoad('voice', ++done / ids.length)))
}
