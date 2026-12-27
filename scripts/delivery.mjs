/*
 * How a line is said, in numbers. A transcript is the same for a shout and a
 * whisper; pitch, breath and loudness are not.
 */
import { spawnSync } from 'node:child_process'

export const RATE = 16000

/** Mono samples of an audio file (or of mp3 bytes). */
export function samples(input) {
    const file = typeof input === 'string'
    const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file ? input : 'pipe:0', '-ac', '1', '-ar', RATE, '-f', 'f32le', 'pipe:1'],
        { input: file ? undefined : input, maxBuffer: 1 << 28 })
    if (r.status !== 0) throw new Error(`ffmpeg is needed to record: ${r.error?.message ?? r.stderr}`)
    return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + (r.stdout.byteLength & ~3)))
}

/** Loudness in dB of every 10 ms. */
export function envelope(x) {
    const n = RATE / 100, out = []
    for (let i = 0; i + n <= x.length; i += n) {
        let s = 0
        for (let j = i; j < i + n; j++) s += x[j] * x[j]
        out.push(10 * Math.log10(s / n + 1e-12))
    }
    return out
}

const median = (a) => a.length ? [...a].sort((p, q) => p - q)[a.length >> 1] : 0
export const semitones = (a, b) => 12 * Math.log2(a / b)

/** pitch: median, Hz. voiced: share of the sounding frames that have a pitch (a
    whisper has none). level: dB while sounding. */
export function delivery(x) {
    const y = new Float32Array(x.length >> 1)
    for (let i = 0; i < y.length; i++) y[i] = (x[i * 2] + x[i * 2 + 1]) / 2
    const rate = RATE / 2, size = 320, hop = 160, lo = Math.floor(rate / 320), hi = Math.ceil(rate / 70)
    const frames = []
    for (let i = 0; i + size + hi < y.length; i += hop) {
        let e = 0
        for (let j = i; j < i + size; j++) e += y[j] * y[j]
        frames.push([i, e])
    }
    const loud = [...frames].sort((a, b) => b[1] - a[1])[Math.floor(frames.length * 0.05)]?.[1] ?? 0
    const heard = frames.filter(([, e]) => e > loud * 0.0144)
    const pitches = []
    for (const [i, e] of heard) {
        const score = []
        for (let lag = lo; lag <= hi; lag++) {
            let s = 0, e2 = 0
            for (let j = i; j < i + size; j++) { s += y[j] * y[j + lag]; e2 += y[j + lag] * y[j + lag] }
            score.push(s / Math.sqrt(e * e2 + 1e-12))
        }
        const top = Math.max(...score)
        if (top < 0.5) continue
        /* the first peak nearly as good as the best, or it reads an octave low */
        const at = score.findIndex((s, k) => s > top * 0.9 && s >= (score[k - 1] ?? -1) && s >= (score[k + 1] ?? -1))
        pitches.push(rate / (lo + at))
    }
    return {
        pitch: median(pitches),
        voiced: pitches.length / Math.max(1, heard.length),
        level: 10 * Math.log10(heard.reduce((s, [, e]) => s + e, 0) / Math.max(1, heard.length) / size + 1e-12),
    }
}
