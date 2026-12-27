/*
 * Records the tour with ElevenLabs.
 *
 *   ELEVENLABS_API_KEY=... ELEVENLABS_VOICE_ID=... npm run voice
 *
 * (or put both in .env.local, which git ignores). Reads src/data/tour.js, writes
 * public/tour/<cue>.mp3 and the word timings in src/data/tourVoice.json. Only
 * cues whose words, voice or model changed are recorded again.
 *
 *   npm run voice -- --dry     list what would be recorded, and call nothing
 *   npm run voice -- --force   record everything again
 *
 * ELEVENLABS_MODEL is optional (default eleven_multilingual_v2).
 * Commit both outputs; the key never leaves this machine.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CUES, spoken } from '../src/data/tour.js'

const path = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url))
if (existsSync(path('.env.local'))) process.loadEnvFile(path('.env.local'))

const KEY = process.env.ELEVENLABS_API_KEY
const VOICE = process.env.ELEVENLABS_VOICE_ID
const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2'
const dry = process.argv.includes('--dry'), force = process.argv.includes('--force')
const OUT = path('src/data/tourVoice.json')

/** Start time of every word, from the per-character timings. */
export function wordStarts({ characters, character_start_times_seconds: starts }) {
    const words = []
    characters.forEach((c, i) => {
        if (/\S/.test(c) && (i === 0 || /\s/.test(characters[i - 1]))) words.push(+starts[i].toFixed(3))
    })
    return words
}

async function record(text) {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
            text,
            model_id: MODEL,
            /* a little loose, so it sounds like talking and not reading */
            voice_settings: { stability: 0.4, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
        }),
    })
    if (!res.ok) throw new Error(`ElevenLabs answered ${res.status}: ${(await res.text()).slice(0, 300)}`)
    return res.json()
}

async function main() {
    const done = JSON.parse(readFileSync(OUT, 'utf8'))
    const hashOf = (text) => createHash('sha256').update([text, VOICE ?? '', MODEL].join('\n')).digest('hex').slice(0, 10)
    const todo = Object.entries(CUES).filter(([id, cue]) =>
        force || done[id]?.v !== hashOf(spoken(cue)) || !existsSync(path(`public/tour/${id}.mp3`)))

    console.log(`${todo.length} of ${Object.keys(CUES).length} cues to record, ${todo.reduce((n, [, c]) => n + spoken(c).length, 0)} characters`)
    if (dry) { todo.forEach(([id, c]) => console.log(`  ${id}: ${spoken(c)}`)); return }
    if (!todo.length) return
    if (!KEY || !VOICE) throw new Error('Set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID (in the environment or .env.local).')

    mkdirSync(path('public/tour'), { recursive: true })
    for (const [id, cue] of todo) {
        const { audio_base64: audio, alignment } = await record(spoken(cue))
        writeFileSync(path(`public/tour/${id}.mp3`), Buffer.from(audio, 'base64'))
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
