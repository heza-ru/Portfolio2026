/*
 * Records everything in src/data/tour.js with ElevenLabs.
 *
 *   ELEVENLABS_API_KEY=... npm run voice      (or put the key in .env.local, which git ignores)
 *
 * Lines that belong together are read in one go (TAKES), a few times over, and
 * cut apart at their pauses. A chapter keeps its steadiest reading whole; a list
 * of separate remarks (each: true) keeps the steadiest reading of every line.
 * The result is written to
 * public/tour/<cue>.mp3 with word timings in src/data/tourVoice.json. Only takes
 * whose words, direction, voice or model changed are recorded again.
 *
 *   npm run voice -- --dry            list what would be recorded, and call nothing
 *   npm run voice -- process works    record just these takes again
 *   npm run voice -- --tries=5        readings to choose from (default 3; each one costs)
 *   npm run voice -- end --fresh      forget the readings kept in .cache and pay for new ones
 *
 * ELEVENLABS_VOICE_ID and ELEVENLABS_MODEL are optional (default: Haider, eleven_v4).
 * Needs ffmpeg. Commit both outputs; the key never leaves this machine.
 */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CUES, TAKES, spoken } from '../src/data/tour.js'
import { RATE, delivery, envelope, samples, semitones } from './delivery.mjs'

const path = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url))
if (existsSync(path('.env.local'))) process.loadEnvFile(path('.env.local'))

const KEY = process.env.ELEVENLABS_API_KEY
const VOICE = process.env.ELEVENLABS_VOICE_ID || 'KO3uSPcCTB0YUmZYBHgR'
const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_v4'
const settingsOf = (take) => ({ stability: take.each ? 0.7 : 0.5, similarity_boost: 0.8 })
const HOME_PITCH = 157      // Hz, how I sound when I am just talking
const LOUDNESS = -19        // LUFS, a whole take at a time
const GAP = '\n\n'
const OUT = path('src/data/tourVoice.json')
const args = process.argv.slice(2)
const only = args.filter(a => !a.startsWith('--'))
const tries = Number(args.find(a => a.startsWith('--tries='))?.slice(8) ?? 3)

/** Start time of every spoken word, from the per-character timings. [Directions]
    come back in the timings like any other text, and are left out. */
export function wordStarts({ characters, character_start_times_seconds: starts }) {
    const words = []
    let tag = false, inWord = false
    characters.forEach((c, i) => {
        if (c === '[') tag = true
        else if (c === ']') { tag = false; inWord = false }
        else if (!tag) {
            const solid = /\S/.test(c)
            if (solid && !inWord) words.push(+starts[i].toFixed(3))
            inWord = solid
        }
    })
    return words
}

const textOf = (take) => `${take.tone} ${take.cues.map(id => spoken(CUES[id])).join(GAP)}`

async function read(take, patience = 4) {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textOf(take), model_id: MODEL, voice_settings: settingsOf(take) }),
    })
    if (res.status === 429 && patience) {
        await new Promise(r => setTimeout(r, 3000))
        return read(take, patience - 1)
    }
    if (!res.ok) throw new Error(`ElevenLabs answered ${res.status}: ${(await res.text()).slice(0, 300)}`)
    const { audio_base64, alignment } = await res.json()
    return { audio_base64, alignment }
}

/** The longest silence between two moments, in seconds. The timings stretch a
    line's last letter over the pause after it, so the sound itself decides. */
export function pause(db, from, to) {
    const a = Math.max(0, Math.floor(from * 100)), b = Math.min(db.length, Math.ceil(to * 100))
    for (const floor of [-50, -45, -40, -35]) {
        let best = [0, 0], s = -1
        for (let i = a; i <= b; i++) {
            const quiet = i < b && db[i] < floor
            if (quiet && s < 0) s = i
            if (!quiet && s >= 0) { if (i - s > best[1] - best[0]) best = [s, i]; s = -1 }
        }
        if (best[1] - best[0] >= 12) return [best[0] / 100, best[1] / 100]
    }
    return null
}

/** Cuts a reading into its lines and says how each one was said. */
function cut(take, { mp3, alignment }) {
    const x = samples(mp3), db = envelope(x), end = x.length / RATE
    const starts = wordStarts(alignment)
    const lines = []
    let w = 0
    for (const id of take.cues) {
        const n = spoken(CUES[id]).split(/\s+/).length
        lines.push({ id, words: starts.slice(w, w += n) })
    }
    if (w !== starts.length) throw new Error(`${starts.length} words came back, ${w} were sent`)
    const problems = []
    lines.forEach((l, i) => {
        const next = lines[i + 1]
        /* the first line starts at the first sound, whatever the timings say */
        const before = i ? lines[i - 1].stop : [0, Math.max(0, db.findIndex(d => d > -45) / 100)]
        l.stop = next ? pause(db, l.words.at(-1), next.words[0] + 0.12) : null
        if (next && !l.stop) { problems.push(`${l.id} runs into ${next.id}`); l.stop = [next.words[0] - 0.05, next.words[0]] }
        l.from = Math.max(0, before[1] - 0.08)
        l.to = next ? Math.min(l.stop[0] + 0.2, l.stop[1]) : end
        Object.assign(l, delivery(x.subarray(Math.floor(l.from * RATE), Math.floor(l.to * RATE))))
    })
    const usual = [...lines].sort((a, b) => a.level - b.level)[lines.length >> 1].level
    const home = take.flat ? null : HOME_PITCH
    let worst = 0
    for (const l of lines) {
        l.off = home ? semitones(l.pitch, home) : 0
        l.push = l.level - usual
        /* 1 is about where it starts to sound like someone else */
        l.odd = Math.max(Math.abs(l.off) / 4, Math.abs(l.push) / 5, (0.75 - l.voiced) / 0.25)
        worst = Math.max(worst, l.odd)
    }
    const score = worst + lines.reduce((s, l) => s + l.odd, 0) / lines.length + problems.length * 3
    return { lines, problems, score }
}

/** When each word of a finished clip is said. The timings that come with a reading
    are up to a second late at the ends of sentences; these are heard from the
    sound itself. Falls back to the others if the words do not match up. */
async function listen(file, cue, patience = 4) {
    const words = spoken(cue).split(/\s+/)
    const form = new FormData()
    form.append('file', new Blob([readFileSync(file)], { type: 'audio/mpeg' }), 'line.mp3')
    form.append('text', words.join(' '))
    const res = await fetch('https://api.elevenlabs.io/v1/forced-alignment', { method: 'POST', headers: { 'xi-api-key': KEY }, body: form })
    if (res.status === 429 && patience) {
        await new Promise(r => setTimeout(r, 2000))
        return listen(file, cue, patience - 1)
    }
    if (!res.ok) return console.warn(`  timings: ${res.status} ${(await res.text()).slice(0, 160)}`)
    const starts = (await res.json()).words.filter(w => /\S/.test(w.text)).map(w => +w.start.toFixed(3))
    if (starts.length === words.length) return starts
    console.warn(`  timings: ${starts.length} words heard, ${words.length} expected in "${words.join(' ')}"`)
}

async function write({ mp3 }, lines, even, v, done) {
    const ff = (list, input) => spawnSync('ffmpeg', ['-hide_banner', '-y', '-i', 'pipe:0', ...list], { input, encoding: 'utf8' })
    /* one gain for the whole reading, so a chapter keeps its ups and downs;
       remarks are heard on their own, and are evened out */
    const loudness = (trim = '') => parseFloat(ff(['-af', `${trim}loudnorm=print_format=json`, '-f', 'null', '-'], mp3).stderr.match(/"input_i" : "([^"]+)"/)[1])
    const whole = loudness()
    await Promise.all(lines.map(async (l) => {
        const file = path(`public/tour/${l.id}.mp3`), length = l.to - l.from
        const trim = `atrim=${l.from.toFixed(3)}:${l.to.toFixed(3)},asetpts=PTS-STARTPTS,`
        /* trimmed inside the filter, so the fades count from the start of the line */
        const made = ff(['-af',
            `${trim}volume=${(LOUDNESS - (even ? loudness(trim) : whole)).toFixed(2)}dB,alimiter=limit=0.7:level=false,afade=t=in:d=0.02,afade=t=out:st=${(length - 0.08).toFixed(3)}:d=0.08`,
            '-ac', '1', '-b:a', '64k', '-map_metadata', '-1', file], mp3)
        if (made.status !== 0) throw new Error(made.stderr.slice(-300))
        if (!(delivery(samples(file)).level > -35)) throw new Error(`${l.id} came out silent`)
        const words = await listen(file, CUES[l.id]) ?? l.words.map(t => +Math.max(0, t - l.from).toFixed(3))
        done[l.id] = { v, a: createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 8), length: +length.toFixed(3), words }
    }))
}

/** Readings are kept in .cache (git ignores it): they cost money, cutting does not. */
async function readings(name, take, v) {
    const file = path(`.cache/voice/${name}-${v}.json`)
    let got = existsSync(file) && !args.includes('--fresh') ? JSON.parse(readFileSync(file, 'utf8')) : []
    const more = tries - got.length
    if (more > 0) {
        got = got.concat(await Promise.all(Array.from({ length: more }, () => read(take))))
        mkdirSync(path('.cache/voice'), { recursive: true })
        writeFileSync(file, JSON.stringify(got))
    }
    return got.map(r => ({ ...r, mp3: Buffer.from(r.audio_base64, 'base64') }))
}

async function main() {
    const old = JSON.parse(readFileSync(OUT, 'utf8'))
    /* lines that are gone from the script go from the timings too */
    const done = Object.fromEntries(Object.entries(old).filter(([id]) => CUES[id]))
    const hashOf = (take) => createHash('sha256').update([textOf(take), VOICE, MODEL, JSON.stringify(settingsOf(take))].join('\n')).digest('hex').slice(0, 10)
    const unknown = only.filter(name => !TAKES[name])
    if (unknown.length) throw new Error(`No such take: ${unknown.join(', ')}. There is: ${Object.keys(TAKES).join(', ')}`)
    const todo = Object.entries(TAKES).filter(([name, take]) => only.length ? only.includes(name)
        : take.cues.some(id => done[id]?.v !== hashOf(take) || !existsSync(path(`public/tour/${id}.mp3`))))

    const letters = todo.reduce((n, [, t]) => n + textOf(t).length, 0)
    console.log(`${todo.length} of ${Object.keys(TAKES).length} takes to record, ${letters} characters, ${tries} readings each`)
    if (args.includes('--dry')) { todo.forEach(([name, t]) => console.log(`\n${name}: ${textOf(t)}`)); return }
    if (!todo.length) return
    if (!KEY) throw new Error('Set ELEVENLABS_API_KEY (in the environment or .env.local).')
    mkdirSync(path('public/tour'), { recursive: true })
    /* the next take is already being read while this one is cut */
    const reading = {}
    let line = Promise.resolve()
    for (const [name, take] of todo) {
        reading[name] = line = line.catch(() => {}).then(() => readings(name, take, hashOf(take)))
        reading[name].catch(() => {})
    }
    for (const [name, take] of todo) {
        const v = hashOf(take)
        const takes = await reading[name]
        const cuts = takes.map((r) => { try { return cut(take, r) } catch (err) { return { score: Infinity, problems: [err.message] } } })
        const best = cuts.reduce((b, c, i) => (c.score < cuts[b].score ? i : b), 0)
        if (cuts[best].score === Infinity) { console.warn(`${name}: no usable reading (${cuts[best].problems[0]})`); continue }
        const usable = cuts.map((c, i) => ({ ...c, i })).filter(c => c.score < Infinity && (c.i === best || !c.problems.length))
        const picked = take.cues.map((_, n) => take.each
            ? usable.map(c => ({ ...c.lines[n], i: c.i })).reduce((a, b) => (b.odd < a.odd ? b : a))
            : { ...cuts[best].lines[n], i: best })
        for (const [i, r] of takes.entries()) {
            const mine = picked.filter(l => l.i === i)
            if (mine.length) await write(r, mine, take.each, v, done)
        }
        writeFileSync(OUT, JSON.stringify(done, null, 2) + '\n')      // saved as it goes
        console.log(`\n${name}: ${take.each ? 'best of each' : `reading ${best + 1}`}, ${tries} readings ${cuts[best].problems.join('; ')}`)
        for (const l of picked) {
            console.log(`  ${l.odd > 1 ? '!' : ' '} ${l.id.padEnd(20)} ${l.pitch.toFixed(0).padStart(4)} Hz  ${l.push.toFixed(1).padStart(5)} dB  voiced ${l.voiced.toFixed(2)}  ${(l.to - l.from).toFixed(1)}s`)
        }
    }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    main().catch(err => { console.error(err.message); process.exit(1) })
}
