import { CUES } from '../data/tour'
import { createVoice, isTalking } from '../components/tour/voice'

/* My voice outside the tour: the taxi form and the asides. It follows the sound
   button, turns the music down while it lasts, and gives way to the tour. */
const root = () => document.documentElement
export const touring = () => root().classList.contains('is-touring')
const tell = (type, detail) => window.dispatchEvent(new CustomEvent(type, { detail }))
const wait = (ms) => new Promise(r => setTimeout(r, ms))

let voice = null, turn = 0, ducked = false, heard = false

/** Phones only let a player talk later if it was touched inside a tap, and some
    lines come outside one (coming back to the tab). Call on the first tap. */
export function primeVoice() {
    if (voice) return
    voice = createVoice()
    voice.unlock('form-help')
}

export function hush() {
    turn++
    voice?.stop()
    tell('aside', null)
    if (ducked && !touring()) tell('duck', false)
    ducked = false
}

/**
 * Say a line, cutting off the one before. Call it inside the tap.
 * caption: show the words in the block, for lines that are nowhere on the page.
 * patient: the sound is just being switched on, so give it a moment.
 */
export async function speak(id, { caption = false, patient = false } = {}) {
    const opening = !heard
    heard = true
    primeVoice()
    hush()
    if (!id) return
    const now = turn
    /* the visit's first tap is also what switches the sound on */
    for (let i = 0; (opening || patient) && i < 12 && root().dataset.sound !== 'on'; i++) await wait(80)
    if (now !== turn || root().dataset.sound !== 'on' || isTalking()) return
    if (!touring()) { ducked = true; tell('duck', true) }
    if (caption) tell('aside', CUES[id].say.join(' '))
    await voice.say(id, () => {})
    if (now === turn) hush()
}
