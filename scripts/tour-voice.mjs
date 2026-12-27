/*
 * Records the tour with ElevenLabs.
 *
 *   ELEVENLABS_API_KEY=... npm run voice
 *
 * (or put the key in .env.local, which git ignores). Reads src/data/tour.js, writes
 * public/tour/<cue>.mp3 and the word timings in src/data/tourVoice.json. Only
 * cues whose words, voice or model changed are recorded again.
 *
 *   npm run voice -- --dry     list what would be recorded, and call nothing
 *   npm run voice -- --force   record everything again
 *
 *   npm run voice -- claim end   record just these again (another take)
 *
 * ELEVENLABS_VOICE_ID and ELEVENLABS_MODEL are optional (default: Haider, eleven_v4).
 * Commit both outputs; the key never leaves this machine.
 */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CUES, spoken } from '../src/data/tour.js'

const path = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url))
if (existsSync(path('.env.local'))) process.loadEnvFile(path('.env.local'))

const KEY = process.env.ELEVENLABS_API_KEY
const VOICE = process.env.ELEVENLABS_VOICE_ID || 'KO3uSPcCTB0YUmZYBHgR'
const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_v4'
/* a little loose, so it sounds like talking and not reading. v4 takes only these
   two; the rest of the delivery is in the [tags] in tour.js */
const SETTINGS = { stability: 0.4, similarity_boost: 0.8 }
const dry = process.argv.includes('--dry'), force = process.argv.includes('--force')
const LOUDNESS = -19         // LUFS
const only = process.argv.slice(2).filter(a => !a.startsWith('--'))
const OUT = path('src/data/tourVoice.json')

/** Start time of every spoken word, from the per-character timings. [Tags] come
    back in the timings like any other text, and are left out. */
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

/** Makes a take ready for the page without touching its timing: one loudness (a
    whisper and a cheer come back 14 dB apart) and half the size, since the intro
    waits for every line. Needs ffmpeg; without it the take stays as it came. */
export function master(file) {
    const ffmpeg = (...args) => spawnSync('ffmpeg', ['-hide_banner', '-y', '-i', file, ...args], { encoding: 'utf8' })
    const heard = ffmpeg('-af', 'loudnorm=print_format=json', '-f', 'null', '-')
    const loud = parseFloat(heard.stderr?.match(/"input_i" : "([^"]+)"/)?.[1])
    if (!Number.isFinite(loud)) return console.warn(`  not mastered: ${file}`)
    const gain = Math.max(-8, Math.min(10, LOUDNESS - loud))
    const out = `${file}.tmp.mp3`
    const made = ffmpeg('-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=0.7:level=false`, '-ac', '1', '-b:a', '64k', '-map_metadata', '-1', out)
    if (made.status === 0) renameSync(out, file)
}

async function record(text) {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
            text,
            model_id: MODEL,
            voice_settings: SETTINGS,
        }),
    })
    if (!res.ok) throw new Error(`ElevenLabs answered ${res.status}: ${(await res.text()).slice(0, 300)}`)
    return res.json()
}

async function main() {
    const done = JSON.parse(readFileSync(OUT, 'utf8'))
    const hashOf = (text) => createHash('sha256').update([text, VOICE, MODEL, JSON.stringify(SETTINGS)].join('\n')).digest('hex').slice(0, 10)
    const unknown = only.filter(id => !CUES[id])
    if (unknown.length) throw new Error(`No such cue: ${unknown.join(', ')}`)
    const todo = Object.entries(CUES).filter(([id, cue]) => only.length ? only.includes(id) :
        force || done[id]?.v !== hashOf(spoken(cue)) || !existsSync(path(`public/tour/${id}.mp3`)))

    console.log(`${todo.length} of ${Object.keys(CUES).length} cues to record, ${todo.reduce((n, [, c]) => n + spoken(c).length, 0)} characters`)
    if (dry) { todo.forEach(([id, c]) => console.log(`  ${id}: ${spoken(c)}`)); return }
    if (!todo.length) return
    if (!KEY) throw new Error('Set ELEVENLABS_API_KEY (in the environment or .env.local).')

    mkdirSync(path('public/tour'), { recursive: true })
    for (const [id, cue] of todo) {
        const { audio_base64: audio, alignment } = await record(spoken(cue))
        writeFileSync(path(`public/tour/${id}.mp3`), Buffer.from(audio, 'base64'))
        master(path(`public/tour/${id}.mp3`))
        done[id] = {
            v: hashOf(spoken(cue)),
            length: +alignment.character_end_times_seconds.at(-1).toFixed(3),
            words: wordStarts(alignment),
        }
        /* saved as it goes, so a failure halfway keeps what was paid for */
        writeFileSync(OUT, JSON.stringify(done, null, 2) + '\n')
        console.log(`  recorded ${id} (${done[id].length}s)`)
    }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    main().catch(err => { console.error(err.message); process.exit(1) })
}
