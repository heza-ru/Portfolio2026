import * as THREE from 'three'
import { damp } from '../../utils/damp'
import { RAMP, drawGlyphAtlas } from '../../utils/glyphs'
import { buildObjects } from './objects'
import { BLUR, BRIGHT, COMPOSITE, FINAL, VERT } from './shaders'

const lerp = (a, b, t) => a + (b - a) * t
const ease = v => v * v * (3 - 2 * v)
const SPAN = 0.315     // object radius as a share of the smaller canvas side

/** Black room with strip lights: hard highlights and deep blacks on the chrome. */
function studio(renderer) {
    const room = new THREE.Scene()
    room.background = new THREE.Color(0x040404)
    const strip = (w, h, pos, power) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }))
        m.position.set(...pos)
        m.lookAt(0, 0, 0)
        room.add(m)
    }
    strip(5, 1.4, [-3, 5, 3], 9)
    strip(1.1, 7, [-6, 0, 2], 5)
    strip(0.7, 6, [5.5, 1, 3.5], 7)
    strip(6, 0.6, [1, -5, 3], 2.5)
    strip(3, 3, [2, 2, -6], 3)
    strip(1.6, 1.6, [1.5, 1.2, 7], 1.6)
    const pmrem = new THREE.PMREMGenerator(renderer)
    const target = pmrem.fromScene(room, 0.015)
    pmrem.dispose()
    room.traverse(c => { c.geometry?.dispose(); c.material?.dispose() })
    return target
}

/**
 * @param canvas  WebGL surface
 * @param hud     2D canvas on top, for the tracking marks
 * @param read    (dt) => { from, to, p, dir }: which two steps are in play, how far
 *                between them, and which way to turn
 */
export async function createProcessScene(canvas, hud, read) {
    const small = window.innerWidth < 768
    const pr = Math.min(window.devicePixelRatio, small ? 1.5 : 2)
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
    renderer.setClearColor(0x000000, 0)
    renderer.autoClear = true

    const cell = new THREE.Vector2(Math.round((small ? 5 : 7) * pr), Math.round((small ? 8 : 11) * pr))
    const atlas = new THREE.CanvasTexture(await drawGlyphAtlas(cell.x, cell.y))
    atlas.minFilter = atlas.magFilter = THREE.NearestFilter
    atlas.generateMipmaps = false

    const env = studio(renderer)
    const scene = new THREE.Scene()
    scene.environment = env.texture
    const key = new THREE.DirectionalLight(0xffffff, 1.5)
    key.position.set(-2, 3, 4)
    scene.add(key)
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50)
    const { items, dispose: disposeObjects } = buildObjects()
    items.forEach(i => { i.outer.visible = false; scene.add(i.outer) })

    const solid = { type: THREE.HalfFloatType, samples: small ? 2 : 4, resolveDepthBuffer: false }
    const flat = { depthBuffer: false }
    const glow = { depthBuffer: false, type: THREE.HalfFloatType }
    const targets = {
        a: new THREE.WebGLRenderTarget(1, 1, solid),
        b: new THREE.WebGLRenderTarget(1, 1, solid),
        mix: new THREE.WebGLRenderTarget(1, 1, flat),
        g0: new THREE.WebGLRenderTarget(1, 1, glow),
        g1: new THREE.WebGLRenderTarget(1, 1, glow),
        g2: new THREE.WebGLRenderTarget(1, 1, glow),
    }
    const pass = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false })
    const composite = pass(COMPOSITE, {
        uA: { value: targets.a.texture }, uB: { value: targets.b.texture }, uAtlas: { value: atlas },
        uRes: { value: new THREE.Vector2() }, uCell: { value: cell }, uR: { value: 1 }, uRow: { value: 14 * pr },
        uP: { value: 0 }, uSeq: { value: 0 }, uTime: { value: 0 }, uGlitch: { value: 0 }, uSweep: { value: 9 },
    })
    const bright = pass(BRIGHT, { uMap: { value: targets.mix.texture }, uCut: { value: 0.55 } })
    const blur = pass(BLUR, { uMap: { value: null }, uStep: { value: new THREE.Vector2() } })
    const final = pass(FINAL, { uMap: { value: targets.mix.texture }, uGlow: { value: targets.g2.texture } })
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), composite)
    quad.frustumCulled = false
    const quadScene = new THREE.Scene().add(quad)
    const quadCamera = new THREE.Camera()
    const draw = (material, target) => {
        quad.material = material
        renderer.setRenderTarget(target)
        renderer.render(quadScene, quadCamera)
    }

    const ctx = hud.getContext('2d')
    let w = 0, h = 0, radius = 0
    const resize = () => {
        w = canvas.clientWidth
        h = canvas.clientHeight
        if (!w || !h) return
        renderer.setPixelRatio(pr)
        renderer.setSize(w, h, false)
        hud.width = Math.round(w * pr)
        hud.height = Math.round(h * pr)
        const size = renderer.getDrawingBufferSize(composite.uniforms.uRes.value)
        /* the objects are multisampled, so 1.5x is plenty */
        const k = Math.min(1, 1.5 / pr)
        targets.a.setSize(Math.round(size.x * k), Math.round(size.y * k))
        targets.b.setSize(Math.round(size.x * k), Math.round(size.y * k))
        targets.mix.setSize(size.x, size.y)
        targets.g0.setSize(size.x >> 2, size.y >> 2)
        targets.g1.setSize(size.x >> 2, size.y >> 2)
        targets.g2.setSize(size.x >> 2, size.y >> 2)
        radius = Math.min(w, h) * SPAN
        composite.uniforms.uR.value = radius * pr
        camera.aspect = w / h
        /* one unit in the scene lands on `radius` pixels */
        camera.position.z = h / (2 * radius * Math.tan(camera.fov * Math.PI / 360))
        camera.updateProjectionMatrix()
    }

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
    const v = new THREE.Vector3()

    /* Tracking marks: brackets, labels and threads between points on the surface */
    const drawHud = (item, t, busy) => {
        ctx.setTransform(pr, 0, 0, pr, 0, 0)
        ctx.clearRect(0, 0, w, h)
        const beat = Math.floor(t * 9)
        const pts = item.marks.map((m, i) => {
            v.copy(m.p).applyMatrix4(item.inner.matrixWorld).project(camera)
            /* trackers never sit perfectly still */
            const j = busy * 26
            const n = Math.sin(beat * 12.9898 + i * 78.233) * 43758.5453
            const r = n - Math.floor(n)
            return { x: (v.x + 1) / 2 * w + (r - 0.5) * j, y: (1 - v.y) / 2 * h + (0.5 - r) * j, label: m.label, on: r > busy * 0.75 }
        }).filter(p => p.on)

        ctx.strokeStyle = 'rgba(240, 237, 232, 0.55)'
        ctx.lineWidth = 0.75
        ctx.beginPath()
        pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
        ctx.stroke()

        const fs = small ? 9 : 11
        ctx.font = `${fs}px "IBM Plex Mono", monospace`
        ctx.textBaseline = 'top'
        pts.forEach((p, i) => {
            ctx.strokeStyle = '#F0EDE8'
            ctx.lineWidth = 1
            if (!p.label) {
                ctx.strokeRect(p.x - 4, p.y - 4, 8, 8)
                return
            }
            const s = (small ? 11 : 15) + (i % 3) * 5, c = 5
            ctx.beginPath()
            for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
                ctx.moveTo(p.x + sx * s, p.y + sy * (s - c))
                ctx.lineTo(p.x + sx * s, p.y + sy * s)
                ctx.lineTo(p.x + sx * (s - c), p.y + sy * s)
            }
            ctx.stroke()
            const pos = `X${(p.x / w).toFixed(3)} Y${(p.y / h).toFixed(3)}`
            const tw = Math.max(ctx.measureText(p.label).width, small ? 0 : ctx.measureText(pos).width) + 8
            const th = small ? fs + 6 : fs * 2 + 9
            const x = Math.max(2, Math.min(w - tw - 2, p.x - s)), y = Math.max(2, p.y - s - th - 3)
            ctx.fillStyle = 'rgba(10, 10, 10, 0.82)'
            ctx.fillRect(x, y, tw, th)
            ctx.fillStyle = '#F0EDE8'
            ctx.fillText(p.label, x + 4, y + 4)
            if (!small) {
                ctx.fillStyle = 'rgba(240, 237, 232, 0.65)'
                ctx.fillText(pos, x + 4, y + fs + 6)
            }
        })
    }

    const u = composite.uniforms
    let last = 0
    const frame = (t) => {
        if (!w) return
        const dt = Math.min(0.05, Math.max(0, t - last))
        last = t
        const { from, to, p, dir = 1 } = read(dt)
        pointer.x = lerp(pointer.x, pointer.tx, damp(0.07, dt))
        pointer.y = lerp(pointer.y, pointer.ty, damp(0.07, dt))

        /* the outgoing object turns edge-on as the incoming one turns to face you */
        const turn = ease(p)
        const pose = (item, spin) => {
            item.outer.rotation.y = Math.sin(t * 0.55) * 0.42 + pointer.x * 0.7 + spin
            item.outer.rotation.x = Math.sin(t * 0.4) * 0.08 + pointer.y * 0.4
            item.outer.position.y = Math.sin(t * 0.8) * 0.02
        }
        const shoot = (item, target) => {
            item.outer.visible = true
            renderer.setRenderTarget(target)
            renderer.render(scene, camera)
            item.outer.visible = false
        }
        if (p < 1) { pose(items[from], dir * turn * Math.PI * 0.95); shoot(items[from], targets.a) }
        if (p > 0) { pose(items[to], dir * (turn - 1) * Math.PI * 0.95); shoot(items[to], targets.b) }

        const busy = Math.max(0, 1 - Math.abs(p - 0.5) * 2)
        u.uP.value = p
        u.uSeq.value = Math.min(from, to) % 3
        u.uTime.value = t
        /* besides the changes, a short hiccup now and then */
        const hiccup = t % 4.6 < 0.16 ? 0.12 : 0
        u.uGlitch.value = busy > 0 ? 0.08 + busy * 0.4 : hiccup
        u.uSweep.value = 1.35 - (t * 0.32 % 1) * 2.7

        draw(composite, targets.mix)
        draw(bright, targets.g0)
        blur.uniforms.uMap.value = targets.g0.texture
        blur.uniforms.uStep.value.set(1 / targets.g1.width, 0)
        draw(blur, targets.g1)
        blur.uniforms.uMap.value = targets.g1.texture
        blur.uniforms.uStep.value.set(0, 1 / targets.g1.height)
        draw(blur, targets.g2)
        draw(final, null)

        drawHud(items[p < 0.5 ? from : to], t, busy)
    }

    resize()
    return {
        resize,
        frame,
        point(x, y) { pointer.tx = x; pointer.ty = y },
        dispose() {
            disposeObjects()
            Object.values(targets).forEach(x => x.dispose())
            ;[composite, bright, blur, final].forEach(m => m.dispose())
            quad.geometry.dispose()
            atlas.dispose()
            env.dispose()
            renderer.dispose()
        },
    }
}
