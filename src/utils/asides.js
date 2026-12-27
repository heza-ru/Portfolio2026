import { WORKS } from '../data/site'
import { isTalking } from '../components/tour/voice'
import { primeVoice, speak, touring } from './siteVoice'

/* Small remarks on what a visitor does. Only for things done on purpose (a
   press, a throw, coming back), never for scrolling or hovering. Doing it again
   gets an answer again; where that would wear thin, the answers take turns. */
const AWAY = 8000           // ms in another tab before it counts as leaving
const THROW = 80            // px a block has to be carried
/* the first is for the first time only, the rest go round */
const POKES = ['poke-0', 'poke-1', 'poke-2', 'poke-3', 'poke-4']
const THROWS = ['throw-0', 'throw-1', 'throw-2', 'throw-3', 'throw-4']
/* seconds before the same line may be said again */
const ONCE = Infinity
const A_WHILE = 180
const STEPPING = 8          // going back and forth with the arrows is not asking

export function installAsides() {
    const said = new Map()
    const say = (id, { rest = 0, ...opts } = {}) => {
        const now = performance.now()
        if (now - (said.get(id) ?? -Infinity) < rest * 1000) return
        said.set(id, now)
        speak(id, { caption: true, ...opts })
    }
    /* let one finish before the next, or a few quick ones are all beginnings */
    const turns = (ids) => {
        let n = 0
        return () => {
            if (isTalking()) return
            say(ids[n < ids.length ? n : 1 + (n - 1) % (ids.length - 1)])
            n++
        }
    }
    const poked = turns(POKES), thrown = turns(THROWS)
    const place = (button, all) => [...document.querySelectorAll(all)].indexOf(button)

    /* on the way down, so the menu and sound buttons still say what they were */
    const onClick = (e) => {
        if (e.isTrusted) primeVoice()
        const on = (sel) => e.target.closest?.(sel)
        /* the tour is still closing: let it finish first */
        if (on('.tour-leave')) return void setTimeout(() => say('tour-leave'), 250)
        if (touring()) return
        let el
        if ((el = on('.works-index button'))) say(`work-${WORKS[place(el, '.works-index button')].id}`, { rest: STEPPING })
        else if ((el = on('.process-steps button'))) say(`step-${place(el, '.process-steps button')}`, { rest: STEPPING })
        else if (on('.block-eye[aria-expanded="false"], .block-now')) say('menu', { rest: ONCE })
        else if (on('.block-foot [aria-pressed="false"]')) say('sound-on', { patient: true })
        else if (e.isTrusted && on('#hero') && !on('a, button')) poked()
    }

    let grab = null
    const onDown = (e) => { grab = e.target.closest?.('.ft-block') ? { x: e.clientX, y: e.clientY } : null }
    const onUp = (e) => {
        if (grab && !touring() && Math.hypot(e.clientX - grab.x, e.clientY - grab.y) > THROW) thrown()
        grab = null
    }

    let left = 0
    const onSeen = () => {
        if (document.hidden) left = performance.now()
        else if (left && performance.now() - left > AWAY && !touring()) say('back', { rest: A_WHILE })
    }
    const onCopied = () => say('email')

    window.addEventListener('click', onClick, true)
    window.addEventListener('pointerdown', onDown, true)
    window.addEventListener('pointerup', onUp, true)
    document.addEventListener('visibilitychange', onSeen)
    window.addEventListener('email-copied', onCopied)
    return () => {
        window.removeEventListener('click', onClick, true)
        window.removeEventListener('pointerdown', onDown, true)
        window.removeEventListener('pointerup', onUp, true)
        document.removeEventListener('visibilitychange', onSeen)
        window.removeEventListener('email-copied', onCopied)
    }
}
