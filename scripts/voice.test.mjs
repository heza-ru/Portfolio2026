import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { CUES, ROUTES, TAKES, spoken } from '../src/data/tour.js'
import { PROCESS, WORKS } from '../src/data/site.js'
import { wordStarts } from './tour-voice.mjs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const timings = JSON.parse(read('src/data/tourVoice.json'))
const count = (s) => s.split(/\s+/).length

test('directions are left out of the word timings', () => {
    const text = '[warmly] Hi there. [in awe] Wow.'
    const at = [...text].map((_, i) => i / 10)
    assert.deepEqual(wordStarts({ characters: [...text], character_start_times_seconds: at }), [0.9, 1.2, 2.8])
})

test('every cue is in one take, word for word, with no directions of its own', () => {
    assert.deepEqual(Object.values(TAKES).flatMap(t => t.cues).sort(), Object.keys(CUES).sort())
    for (const [id, cue] of Object.entries(CUES)) {
        assert.equal(count(spoken(cue)), count(cue.say.join(' ')), id)
        assert.doesNotMatch(spoken(cue), /\[/, id)
    }
})

test('every cue is recorded, one timing a word, in order', () => {
    for (const [id, cue] of Object.entries(CUES)) {
        assert.ok(existsSync(new URL(`../public/tour/${id}.mp3`, import.meta.url)), `${id}.mp3 is missing: npm run voice`)
        const { words, length } = timings[id]
        assert.equal(words.length, count(cue.say.join(' ')), id)
        words.forEach((t, i) => assert.ok(t >= (words[i - 1] ?? 0) && t < length, `${id}, word ${i}`))
    }
})

test('the form says what it shows', () => {
    const form = read('src/components/ClaimForm.jsx')
    for (const [id, cue] of Object.entries(CUES)) if (id.startsWith('form-')) assert.ok(form.includes(cue.say[0]), id)
    ROUTES.forEach(r => r.cues.forEach(id => assert.ok(CUES[id], id)))
})

test('every aside that can be asked for exists', () => {
    const asked = [...read('src/utils/asides.js').matchAll(/'((?:poke|throw)-\d|menu|sound-on|back|email|tour-leave)'/g)].map(m => m[1])
    assert.ok(asked.length > 9)
    for (const id of [...asked, ...WORKS.map(w => `work-${w.id}`), ...PROCESS.map((_, i) => `step-${i}`)]) assert.ok(CUES[id], id)
})

test('the intro waits for every line, so together they stay small', () => {
    const size = Object.keys(CUES).reduce((n, id) => n + statSync(new URL(`../public/tour/${id}.mp3`, import.meta.url)).size, 0)
    assert.ok(size < 2_000_000, `${size} bytes`)
})
