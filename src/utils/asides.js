import { WORKS } from '../data/site'
import { speak, touring } from './siteVoice'

/* Small remarks on what a visitor does. Only for things done on purpose (a
   press, a throw, coming back), never for scrolling or hovering, and each is
   said once a visit: a joke told twice is a bug. */
const AWAY = 8000           // ms in another tab before it counts as leaving
const THROW = 80            // px a block has to be carried
const POKES = ['poke-0', 'poke-1', 'poke-2']
const THROWS = ['throw-0', 'throw-1', 'throw-2']

export function installAsides() {
    const said = new Set()
    const once = (id, opts) => {
        if (!id || said.has(id)) return
        said.add(id)
        speak(id, { caption: true, ...opts })
    }
    const next = (ids) => once(ids.find(id => !said.has(id)))
    const place = (button, all) => [...document.querySelectorAll(all)].indexOf(button)

    /* on the way down, so the menu and sound buttons still say what they were */
    const onClick = (e) => {
        const on = (sel) => e.target.closest?.(sel)
        /* the tour is still closing: let it finish first */
        if (on('.tour-leave')) return void setTimeout(() => once('tour-leave'), 250)
        if (touring()) return
        let el
        if ((el = on('.works-index button'))) once(`work-${WORKS[place(el, '.works-index button')].id}`)
        else if ((el = on('.process-steps button'))) once(`step-${place(el, '.process-steps button')}`)
        else if (on('.block-eye[aria-expanded="false"], .block-now')) once('menu')
        else if (on('.block-foot [aria-pressed="false"]')) once('sound-on', { patient: true })
        else if (e.isTrusted && on('#hero') && !on('a, button')) next(POKES)
    }

    let grab = null
    const onDown = (e) => { grab = e.target.closest?.('.ft-block') ? { x: e.clientX, y: e.clientY } : null }
    const onUp = (e) => {
        if (grab && !touring() && Math.hypot(e.clientX - grab.x, e.clientY - grab.y) > THROW) next(THROWS)
        grab = null
    }

    let left = 0
    const onSeen = () => {
        if (document.hidden) left = performance.now()
        else if (left && performance.now() - left > AWAY && !touring()) once('back')
    }
    const onCopied = () => once('email')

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
