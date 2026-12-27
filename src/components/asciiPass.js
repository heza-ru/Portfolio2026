import * as THREE from 'three'
import { RAMP } from '../utils/glyphs'

/*
 * Shape-matched ASCII pass (WebGL2).
 *
 *   scene -> tone pass (2x3 texels per cell) -> cell pass (1 texel per cell) -> print
 *
 * Every glyph is measured in the font actually loaded: how much ink sits in each of
 * 2x3 regions. Every cell is measured the same way and takes the nearest glyph, so
 * edges land on / \ _ | and flat areas are ordered by true ink coverage.
 *
 * Method after Alex Harri, "ASCII characters are not pixels" (MIT, (c) 2025 Alex Harri Jonsson)
 * and Edoardo Lunardi / Codrops "ascii-logo" (MIT, (c) 2009-2026 Codrops). Shaders written
 * fresh; the two contrast formulas (local and directional exponent) are theirs.
 */

/* Flat areas use only the ramp; cells with an edge in them may also use these.
   Letters fit some corners better, but read as noise across a face. */
const EDGE_GLYPHS = '/\\|_\'",`^'

const SX = 2, SY = 3, N = SX * SY
const TONEMAP = {
    [THREE.LinearToneMapping]: 'LinearToneMapping',
    [THREE.ReinhardToneMapping]: 'ReinhardToneMapping',
    [THREE.CineonToneMapping]: 'CineonToneMapping',
    [THREE.ACESFilmicToneMapping]: 'ACESFilmicToneMapping',
    [THREE.AgXToneMapping]: 'AgXToneMapping',
    [THREE.NeutralToneMapping]: 'NeutralToneMapping',
}

/** One row of glyphs plus, per glyph, the ink in each region (left to right, bottom to top). */
async function measureGlyphs(chars, w, h) {
    const font = `bold ${Math.round(h * 0.92)}px "IBM Plex Mono", monospace`
    await Promise.race([
        document.fonts?.load(font, chars).catch(() => {}),
        new Promise(r => setTimeout(r, 1500)),
    ])
    const canvas = document.createElement('canvas')
    canvas.width = w * chars.length
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    ctx.font = font
    ctx.fillStyle = '#fff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (let i = 0; i < chars.length; i++) ctx.fillText(chars[i], (i + 0.5) * w, h * 0.54)

    const px = ctx.getImageData(0, 0, canvas.width, h).data
    const ink = new Float32Array(chars.length * N)
    const peak = new Float32Array(N)
    for (let g = 0; g < chars.length; g++) {
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const s = Math.floor((x + 0.5) / w * SX) + SX * Math.floor((h - y - 0.5) / h * SY)
            ink[g * N + s] += px[(y * canvas.width + g * w + x) * 4 + 3]
        }
        for (let s = 0; s < N; s++) peak[s] = Math.max(peak[s], ink[g * N + s])
    }
    /* Each region against its own maximum, or the corners could never read as full.
       The spare last channel holds the glyph's total ink against the densest one. */
    const data = new Float32Array(chars.length * 2 * 4)
    const total = g => ink.subarray(g * N, g * N + N).reduce((a, b) => a + b, 0)
    const densest = Math.max(...Array.from(chars, (_, g) => total(g)))
    for (let g = 0; g < chars.length; g++) {
        for (let s = 0; s < N; s++) data[g * 8 + s] = ink[g * N + s] / (peak[s] || 1)
        data[g * 8 + 7] = total(g) / densest
    }
    return { canvas, data }
}

const FULLSCREEN = 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }'

export async function createAsciiPass(renderer, {
    cellW, cellH, samples, sceneScale,
    edge = 1.5,        // darkens the dim side of an edge; 1 = off
    contrast = 1.2,    // exaggerates differences inside a cell; 1 = off
    hold = 0.1,        // a new glyph must be nearer by this much; 0 = off
}) {
    const charset = RAMP + EDGE_GLYPHS
    const pr = renderer.getPixelRatio()
    const cell = new THREE.Vector2(Math.round(cellW * pr), Math.round(cellH * pr))
    const { canvas, data } = await measureGlyphs(charset, cell.x, cell.y)
    const atlas = new THREE.CanvasTexture(canvas)
    atlas.minFilter = atlas.magFilter = THREE.NearestFilter
    atlas.generateMipmaps = false
    const shapes = new THREE.DataTexture(data, 2, charset.length, THREE.RGBAFormat, THREE.FloatType)
    shapes.needsUpdate = true

    const scenePass = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples, resolveDepthBuffer: false })
    const small = { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }
    const tones = new THREE.WebGLRenderTarget(1, 1, small)
    let cells = new THREE.WebGLRenderTarget(1, 1, small)
    let last = new THREE.WebGLRenderTarget(1, 1, small)

    const uRes = { value: new THREE.Vector2() }
    const uCell = { value: cell }
    const uScene = { value: scenePass.texture }
    const uTones = { value: tones.texture }
    const make = (uniforms, fragmentShader) => new THREE.ShaderMaterial({
        depthTest: false, depthWrite: false, toneMapped: true, uniforms, vertexShader: FULLSCREEN, fragmentShader,
    })

    /* Targets get no tone mapping from three, so it is applied here by name */
    const tone = make({ uScene, uRes, uCell }, `
        #include <tonemapping_pars_fragment>
        uniform sampler2D uScene;
        uniform vec2 uRes, uCell;
        vec2 light(vec2 px) {
            vec2 uv = px / uRes;
            if (uv.x > 1.0 || uv.y > 1.0) return vec2(0.0);
            vec4 c = texture2D(uScene, uv);
            c.rgb = sRGBTransferOETF(vec4(${TONEMAP[renderer.toneMapping] ?? 'saturate'}(c.rgb), 1.0)).rgb;
            return vec2(dot(c.rgb, vec3(0.299, 0.587, 0.114)), c.a);
        }
        void main() {
            vec2 region = uCell / vec2(${SX}.0, ${SY}.0);
            vec2 mid = gl_FragCoord.xy * region, q = region * 0.25;
            gl_FragColor = vec4(0.25 * (light(mid + q) + light(mid - q)
                + light(mid + vec2(q.x, -q.y)) + light(mid + vec2(-q.x, q.y))), 0.0, 1.0);
        }`)

    const match = make({
        uTones, uShapes: { value: shapes }, uLast: { value: null }, uHold: { value: hold },
    }, `
        uniform sampler2D uTones, uShapes, uLast;
        uniform float uHold;
        const ivec2 R = ivec2(${SX}, ${SY});
        vec2 at(ivec2 p) { return texelFetch(uTones, clamp(p, ivec2(0), textureSize(uTones, 0) - 1), 0).rg; }
        void main() {
            ivec2 id = ivec2(gl_FragCoord.xy), base = id * R;

            /* Same local contrast as before: exaggerate the difference from the surroundings */
            ivec2 far = R * ivec2(6, 4), mid = base + R / 2;
            float around = 0.25 * (at(mid + ivec2(far.x, 0)).r + at(mid - ivec2(far.x, 0)).r
                + at(mid + ivec2(0, far.y)).r + at(mid - ivec2(0, far.y)).r);
            float lift = 1.6 * step(0.05, around);

            /* The cell's regions and a ring of its neighbours' */
            float t[${(SX + 2) * (SY + 2)}];
            for (int y = 0; y < ${SY + 2}; y++) for (int x = 0; x < ${SX + 2}; x++) {
                vec2 c = at(base + ivec2(x, y) - 1);
                t[y * ${SX + 2} + x] = max(smoothstep(0.3, 1.0, c.r + (c.r - around) * lift), 0.12 * c.g);
            }

            float v[${N}];
            float top = 0.0;
            for (int s = 0; s < ${N}; s++) {
                ivec2 p = ivec2(s % ${SX}, s / ${SX}) + 1;
                float own = t[p.y * ${SX + 2} + p.x], peak = own;
                for (int y = max(p.y - 2, 0); y <= min(p.y + 2, ${SY + 1}); y++)
                for (int x = p.x - 1; x <= p.x + 1; x++) {
                    if (x > 0 && x < ${SX + 1} && y > 0 && y < ${SY + 1}) continue;
                    peak = max(peak, t[y * ${SX + 2} + x]);
                }
                v[s] = peak > 0.0 ? pow(own / peak, ${edge.toFixed(2)}) * peak : 0.0;
                top = max(top, v[s]);
            }
            float low = top, mean = 0.0;
            for (int s = 0; s < ${N}; s++) {
                v[s] = top > 0.0 ? pow(v[s] / top, ${contrast.toFixed(2)}) * top : 0.0;
                low = min(low, v[s]);
                mean += v[s] / ${N}.0;
            }
            /* 0: flat, go by total ink. 1: an edge runs through, go by shape. */
            float shaped = smoothstep(0.12, 0.4, top - low);

            vec4 a = vec4(v[0], v[1], v[2], v[3]);
            vec2 b = vec2(v[4], v[5]);
            int held = int(texelFetch(uLast, id, 0).r * 255.0 + 0.5), best = 0;
            float bestD = 1e9, heldD = 1e9;
            for (int g = 0; g < ${charset.length}; g++) {
                vec4 da = a - texelFetch(uShapes, ivec2(0, g), 0);
                vec4 rest = texelFetch(uShapes, ivec2(1, g), 0);
                vec2 db = b - rest.rg;
                float d = mix(2.4 * abs(mean - rest.a) + (g < ${RAMP.length} ? 0.0 : 0.5),
                    sqrt(dot(da, da) + dot(db, db)), shaped);
                if (d < bestD) { bestD = d; best = g; }
                if (g == held) heldD = d;
            }
            if (heldD < bestD + uHold) best = held;
            gl_FragColor = vec4(float(best) / 255.0, top, 0.0, 1.0);
        }`)

    const print = make({
        uScene, uRes, uCell, uCells: { value: null }, uAtlas: { value: atlas },
        uLens: { value: new THREE.Vector3() },   // x, y, radius in device px, origin bottom-left
    }, `
        uniform sampler2D uScene, uCells, uAtlas;
        uniform vec2 uRes, uCell;
        uniform vec3 uLens;
        const vec3 PAPER = vec3(0.941, 0.929, 0.910);
        const vec3 INK = vec3(0.039);
        void main() {
            vec2 id = floor(gl_FragCoord.xy / uCell);
            if (distance((id + 0.5) * uCell, uLens.xy) < uLens.z) {
                vec4 c = texture2D(uScene, gl_FragCoord.xy / uRes);
                c.rgb = linearToOutputTexel(vec4(toneMapping(c.rgb), 1.0)).rgb;
                gl_FragColor = vec4(INK * (1.0 - c.a) + c.rgb, 1.0);
                return;
            }
            vec2 c = texelFetch(uCells, ivec2(id), 0).rg;
            ivec2 px = ivec2(gl_FragCoord.xy - id * uCell);
            float ink = texelFetch(uAtlas, px + ivec2(int(c.r * 255.0 + 0.5) * int(uCell.x), 0), 0).a;
            gl_FragColor = vec4(mix(INK, PAPER, ink * (0.32 + 0.68 * c.g)), 1.0);
        }`)

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), tone)
    quad.frustumCulled = false
    const quadScene = new THREE.Scene().add(quad)
    const quadCamera = new THREE.Camera()
    const draw = (material, target) => {
        quad.material = material
        renderer.setRenderTarget(target)
        renderer.render(quadScene, quadCamera)
    }

    return {
        lens: print.uniforms.uLens.value,
        resize() {
            const size = renderer.getDrawingBufferSize(uRes.value)
            const cols = Math.ceil(size.x / cell.x), rows = Math.ceil(size.y / cell.y)
            scenePass.setSize(Math.round(size.x * sceneScale), Math.round(size.y * sceneScale))
            tones.setSize(cols * SX, rows * SY)
            cells.setSize(cols, rows)
            last.setSize(cols, rows)
        },
        render(scene, camera) {
            renderer.setRenderTarget(scenePass)
            renderer.render(scene, camera)
            draw(tone, tones)
            match.uniforms.uLast.value = last.texture
            draw(match, cells)
            print.uniforms.uCells.value = cells.texture
            draw(print, null)
            ;[cells, last] = [last, cells]
        },
        dispose() {
            for (const x of [scenePass, tones, cells, last, atlas, shapes, tone, match, print, quad.geometry]) x.dispose()
        },
    }
}
