import { useEffect, useRef } from 'react'
import { RAMP, drawGlyphAtlas } from '../utils/glyphs'

const FRAG = `
precision highp float;
uniform sampler2D uAtlas;
uniform vec2 uRes, uCell;
uniform vec3 uPointer;      // x, y, strength
uniform vec4 uRing;         // x, y, age in s, -
uniform float uTime, uLevel;

void main() {
    vec2 id = floor(gl_FragCoord.xy / uCell);
    vec2 px = (id + 0.5) * uCell;
    vec2 p = px / uCell.y * 0.055;          // same wave size on every screen
    float t = uTime * 0.32;

    /* swells that bend each other */
    float bend = sin(p.y * 0.9 + t) + 0.6 * sin(p.y * 1.7 - p.x * 0.4 - t * 1.3);
    float w = sin(p.x * 1.25 + bend * 1.15 + t * 0.9);
    w += 0.5 * sin(p.x * 0.55 - p.y * 1.1 + bend * 0.6 - t * 1.4);
    w = w / 3.0 + 0.5;

    float d = distance(px, uPointer.xy) / uCell.y;
    w += uPointer.z * 0.55 * exp(-d * d * 0.012) * (0.6 + 0.4 * sin(d * 0.9 - uTime * 6.0));

    float ring = distance(px, uRing.xy) / uCell.y - uRing.z * 34.0;
    w += 0.8 * exp(-ring * ring * 0.06) * exp(-uRing.z * 1.1);

    /* shoreline: the water thins out towards the top */
    float y = px.y / uRes.y;
    float shore = 1.0 - smoothstep(0.45, 1.0, y + 0.1 * sin(p.x * 0.8 + t));
    w = clamp(w * (0.85 + uLevel * 0.6), 0.0, 1.0) * shore;

    float n = floor(w * ${(RAMP.length - 0.01).toFixed(2)});
    vec2 uv = fract(gl_FragCoord.xy / uCell);
    float ink = texture2D(uAtlas, vec2((n + uv.x) / ${RAMP.length}.0, uv.y)).a;
    gl_FragColor = vec4(mix(vec3(0.039), vec3(0.941, 0.929, 0.910), ink * (0.12 + 0.88 * w)), 1.0);
}`

function program(gl) {
    const make = (type, src) => {
        const s = gl.createShader(type)
        gl.shaderSource(s, src)
        gl.compileShader(s)
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
        return s
    }
    const p = gl.createProgram()
    gl.attachShader(p, make(gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }'))
    gl.attachShader(p, make(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(p)
    gl.useProgram(p)
    return p
}

/** Sea of glyphs. Swells under the pointer, rings out on press, rises with the ambience. */
export default function AsciiWaves({ audioDataRef = null }) {
    const ref = useRef(null)

    useEffect(() => {
        const canvas = ref.current
        const host = canvas.parentElement
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        const gl = canvas.getContext('webgl', { antialias: false, alpha: false })
        if (!gl) return             // the section reads fine on plain black

        let disposed = false, raf = 0, visible = false, ready = false
        let time = 4, last = 0, level = 0
        const pointer = { x: 0, y: 0, tx: 0, ty: 0, z: 0, tz: 0 }
        const ring = { x: 0, y: 0, age: 99 }
        const pr = Math.min(window.devicePixelRatio, 2)
        const cell = [Math.round(12 * pr), Math.round(15 * pr)]
        let u

        const draw = () => {
            gl.uniform1f(u.uTime, time)
            gl.uniform1f(u.uLevel, level)
            gl.uniform3f(u.uPointer, pointer.x, pointer.y, pointer.z)
            gl.uniform4f(u.uRing, ring.x, ring.y, ring.age, 0)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
        }
        const resize = () => {
            canvas.width = Math.round(canvas.clientWidth * pr)
            canvas.height = Math.round(canvas.clientHeight * pr)
            gl.viewport(0, 0, canvas.width, canvas.height)
            if (!ready) return
            gl.uniform2f(u.uRes, canvas.width, canvas.height)
            draw()
        }
        const frame = (now) => {
            raf = requestAnimationFrame(frame)
            const dt = Math.min(0.05, (now - last) / 1000)
            last = now
            time += dt
            ring.age += dt
            const ease = 1 - Math.exp(-dt * 7)
            pointer.x += (pointer.tx - pointer.x) * ease
            pointer.y += (pointer.ty - pointer.y) * ease
            pointer.z += (pointer.tz - pointer.z) * ease
            level += ((audioDataRef?.current?.volume || 0) - level) * ease * 0.4
            draw()
        }
        const sync = () => {
            cancelAnimationFrame(raf)
            if (disposed || !ready || !visible || document.hidden) return
            if (still) return draw()
            last = performance.now()
            raf = requestAnimationFrame(frame)
        }
        const toCanvas = (e) => {
            const box = canvas.getBoundingClientRect()
            return [(e.clientX - box.left) * pr, (box.bottom - e.clientY) * pr]
        }
        const onMove = (e) => { [pointer.tx, pointer.ty] = toCanvas(e); pointer.tz = 1 }
        const onLeave = () => { pointer.tz = 0 }
        const onDown = (e) => { [ring.x, ring.y] = toCanvas(e); ring.age = 0 }

        drawGlyphAtlas(...cell).then((atlas) => {
            if (disposed) return
            const p = program(gl)
            u = Object.fromEntries(['uAtlas', 'uRes', 'uCell', 'uPointer', 'uRing', 'uTime', 'uLevel']
                .map(n => [n, gl.getUniformLocation(p, n)]))
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
            const a = gl.getAttribLocation(p, 'a')
            gl.enableVertexAttribArray(a)
            gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
            gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas)
            for (const [k, v] of [['MIN_FILTER', 'NEAREST'], ['MAG_FILTER', 'NEAREST'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) {
                gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], gl[v])
            }
            gl.uniform2f(u.uCell, ...cell)
            ready = true
            resize()
            sync()
        }).catch(err => console.error('Waves failed to start', err))

        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync() })
        io.observe(canvas)
        const ro = new ResizeObserver(resize)
        ro.observe(canvas)
        document.addEventListener('visibilitychange', sync)
        host.addEventListener('pointermove', onMove, { passive: true })
        host.addEventListener('pointerleave', onLeave)
        host.addEventListener('pointerdown', onDown, { passive: true })

        return () => {
            disposed = true
            cancelAnimationFrame(raf)
            io.disconnect()
            ro.disconnect()
            document.removeEventListener('visibilitychange', sync)
            host.removeEventListener('pointermove', onMove)
            host.removeEventListener('pointerleave', onLeave)
            host.removeEventListener('pointerdown', onDown)
        }
    }, [audioDataRef])

    return <canvas ref={ref} className="waves" aria-hidden="true" />
}
