import { WORKS } from '../../data/site'

/* What the block says and offers in each section.

   A line's key says when it fits, matched against what the visitor is doing:
     [skimming, lingering, reaching for the block, busy in this section]
   The first line is the default. `parts` are the steps inside a section. */
export const SECTIONS = [
    { id: 'hero', name: 'Portrait', lines: [
        { text: 'That’s me, made of letters', key: [1, 0, 0, 0] },
        { text: 'Move over it to look underneath', key: [0, 1, 0, 0] },
        { text: 'I can show you around', key: [0, 0, 1, 0] },
    ] },
    { id: 'about', name: 'Who I am', lines: [
        { text: 'Engineer, designer, consultant', key: [1, 0, 0, 0] },
        { text: 'Together they spell my job', key: [0, 1, 0, 0] },
        { text: 'I can show you around', key: [0, 0, 1, 0] },
    ] },
    { id: 'works', name: 'Works', stage: '.works-stage', parts: '.works-index button', part: '.works-item', lines: [
        { text: (i, n) => `Works, ${i + 1} of ${n}`, key: [1, 0, 0, 0] },
        { text: (i) => WORKS[i].category, key: [0, 1, 0, 0] },
        { text: 'The arrows throw the next print', key: [0, 0, 1, 0] },
    ] },
    { id: 'recognition', name: 'Recognition', lines: [
        { text: 'From GitHub and Whatfix', key: [1, 0, 0, 0] },
        { text: 'Press a row to see the source', key: [0, 1, 1, 0] },
    ] },
    { id: 'process', name: 'How I work', stage: '.process-stage', parts: '.process-steps button', part: '.process-steps li', lines: [
        { text: (i, n) => `How I work, ${i + 1} of ${n}`, key: [1, 0, 0, 0] },
        { text: 'The arrows go step by step', key: [0, 0.7, 1, 0] },
    ] },
    { id: 'play', name: 'Your turn', lines: [
        { text: 'One form. Good luck', key: [1, 0, 0, 0] },
        { text: 'The help button is right there', key: [0, 1, 0, 0] },
        { text: 'It’s not you, it’s the form', key: [0, 0, 0, 1] },
    ] },
    { id: 'logs', name: 'Logs', lines: [
        { text: 'The three latest', key: [1, 0, 0, 0] },
        { text: 'There’s plenty more', key: [0, 1, 1, 0] },
    ] },
    { id: 'contact', name: 'Contact', lines: [
        { text: 'Throw the blocks around', key: [1, 0, 0, 0] },
        { text: 'Or write to me', key: [0, 1, 1, 0] },
        { text: 'Good arm', key: [0, 0, 0, 1] },
    ] },
]

/** The one thing worth offering here; the tour, unless there is something better. */
export function offerFor(id, part) {
    if (id === 'works' && part !== null && WORKS[part]) return { href: WORKS[part].link, label: 'Open', out: true }
    if (id === 'logs') return { href: '/logs/', label: 'All logs' }
    if (id === 'contact') return { email: true }
    return null
}
