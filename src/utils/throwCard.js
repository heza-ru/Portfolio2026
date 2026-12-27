/* A print thrown onto a pile, as a pure function of time. It is solved
   backwards from where the print rests, so it always lands exactly there and
   can be played in reverse. Lengths are in hundredths of the longer screen side.

   In the air it slows with linear drag; on the pile friction stops the slide
   and the spin together (paper doesn't spring back); only the tilt settles
   like a damped spring, and the lower edge never goes through the pile. */
export const CONTACT = 0.42               // seconds from the hand to the pile
const SLIDE = 0.3, SETTLE = 0.46
const FAR = 78, SKID = 6.5, DRAG = 1.2
const LIFT = 24, ARC = 14                 // height at release, and extra on the way
const TILT_START = 22, TILT_CONTACT = 7
const WOBBLE = 2 * Math.PI / 0.22, DAMP = 0.5
const EYE = 120                           // viewing distance
const RAD = Math.PI / 180
const RELEASE = EYE / (EYE - LIFT)        // how much bigger the print looks when it leaves the hand

export const LANDED = CONTACT + SETTLE

/** How far away a print must start to be wholly off screen. `room` is the space
    from its resting centre to the right and bottom screen edges, `half` its half size. */
export function farEnough(rest, room, half) {
    const dir = rest.from * RAD, turn = (rest.rot + rest.spin) * RAD
    const c = Math.abs(Math.cos(turn)), s = Math.abs(Math.sin(turn))
    return Math.max(FAR, Math.min(
        (room.x - rest.x + RELEASE * (half.x * c + half.y * s)) / Math.cos(dir),
        (room.y - rest.y + RELEASE * (half.x * s + half.y * c)) / Math.sin(dir)))
}

/** `rest` = { x, y, rot, from, spin }; `from` is the side it comes from, in degrees.
    `far` is where it starts, `reach` half its length along the throw. */
export function throwCard(time, rest, far = FAR, reach = 0) {
    const t = Math.min(Math.max(time, 0), LANDED)
    const s = t - CONTACT
    const skid = SKID / far
    const rate = (TILT_CONTACT - TILT_START) / CONTACT
    let left, tilt, z = 0
    if (s < 0) {
        const p = t / CONTACT
        left = skid + (1 - skid) * Math.expm1(-DRAG * s) / Math.expm1(DRAG * CONTACT)
        tilt = TILT_CONTACT + rate * s
        z = (1 - p) * (LIFT + ARC * p)
    } else {
        left = skid * Math.max(0, 1 - s / SLIDE) ** 2
        const a = DAMP * WOBBLE, w = WOBBLE * Math.sqrt(1 - DAMP * DAMP)
        tilt = Math.exp(-a * s) * (TILT_CONTACT * Math.cos(w * s) + (rate + a * TILT_CONTACT) / w * Math.sin(w * s))
            * (1 - (s / SETTLE) ** 3)
    }
    /* resting on its lower edge until it lies flat */
    z = Math.max(z, reach * Math.abs(Math.sin(tilt * RAD)))
    const dir = rest.from * RAD
    return {
        x: rest.x + far * left * Math.cos(dir),
        y: rest.y + far * left * Math.sin(dir),
        z,
        rot: rest.rot + rest.spin * left,
        tilt,
        scale: EYE / (EYE - z),
        dir,
    }
}

/** How hard a landing print shoves the one under it (0..1), and it stays shoved. */
export function shove(time) {
    const s = time - CONTACT
    return s <= 0 ? 0 : 1 - Math.exp(-s / 0.05)
}
