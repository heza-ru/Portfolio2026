import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

/* Four chrome props, one per step, each about one unit in radius.
   `marks` are surface points the tracking overlay pins itself to. */

/** Fine engraved traces, so large faces still catch detail in the reflections. */
function engraving() {
    const c = document.createElement('canvas')
    c.width = c.height = 512
    const g = c.getContext('2d')
    g.fillStyle = '#808080'
    g.fillRect(0, 0, 512, 512)
    let seed = 7
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    g.lineWidth = 2
    for (let i = 0; i < 170; i++) {
        let x = Math.floor(rnd() * 64) * 8, y = Math.floor(rnd() * 64) * 8
        g.strokeStyle = rnd() > 0.5 ? '#d8d8d8' : '#303030'
        g.beginPath()
        g.moveTo(x, y)
        for (let k = 0; k < 3; k++) {
            const d = (1 + Math.floor(rnd() * 5)) * 8, a = Math.floor(rnd() * 8) * Math.PI / 4
            x += Math.cos(a) * d
            y += Math.sin(a) * d
            g.lineTo(x, y)
        }
        g.stroke()
        g.strokeRect(x - 2, y - 2, 4, 4)
    }
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    return t
}

/** One mesh per material instead of one per part: about 4 draws per object, not 30. */
function merge(group) {
    const parts = new Map()
    const keep = []
    group.updateMatrixWorld(true)
    group.traverse(m => {
        if (!m.isMesh) return
        if (m.isInstancedMesh) { keep.push(m); return }
        const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
        g.applyMatrix4(m.matrixWorld)
        if (!parts.has(m.material)) parts.set(m.material, [])
        parts.get(m.material).push(g)
        m.geometry.dispose()
    })
    group.clear()
    parts.forEach((list, material) => {
        group.add(new THREE.Mesh(mergeGeometries(list), material))
        list.forEach(g => g.dispose())
    })
    keep.forEach(m => group.add(m))
}

export function buildObjects() {
    const bump = engraving()
    const chrome = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.2, bumpMap: bump, bumpScale: 1.2 })
    const plain = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.14 })
    const dark = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 1, roughness: 0.32 })
    const lit = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.4, roughness: 0.35, emissive: 0xffffff, emissiveIntensity: 0.35 })

    const add = (group, geometry, material, pos = [0, 0, 0], rot = [0, 0, 0]) => {
        const m = new THREE.Mesh(geometry, material)
        m.position.set(...pos)
        m.rotation.set(...rot)
        group.add(m)
        return m
    }
    const UP = new THREE.Vector3(0, 1, 0)
    const rod = (group, a, b, r) => {
        const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va)
        const m = add(group, new THREE.CylinderGeometry(r, r, d.length(), 16), plain, va.clone().addScaledVector(d, 0.5).toArray())
        m.quaternion.setFromUnitVectors(UP, d.normalize())
    }
    const wrap = (inner, marks, rot = [0, 0, 0]) => {
        merge(inner)
        inner.rotation.set(...rot)
        const outer = new THREE.Group()
        outer.add(inner)
        return { outer, inner, marks: marks.map(m => ({ label: m[0], p: new THREE.Vector3(...m[1]) })) }
    }

    /* Listen: microphone */
    const mic = new THREE.Group()
    add(mic, new THREE.SphereGeometry(0.4, 48, 32), dark, [0, 0.52, 0])
    for (let i = 1; i < 10; i++) {
        const a = i / 10 * Math.PI
        add(mic, new THREE.TorusGeometry(0.44 * Math.sin(a), 0.014, 8, 64), plain, [0, 0.52 + 0.44 * Math.cos(a), 0], [Math.PI / 2, 0, 0])
    }
    for (let i = 0; i < 12; i++) add(mic, new THREE.TorusGeometry(0.44, 0.011, 8, 64), plain, [0, 0.52, 0], [0, i / 12 * Math.PI, 0])
    add(mic, new THREE.TorusGeometry(0.45, 0.05, 16, 72), plain, [0, 0.5, 0], [Math.PI / 2, 0, 0])
    add(mic, new THREE.CylinderGeometry(0.36, 0.32, 0.16, 48), plain, [0, 0.06, 0])
    add(mic, new THREE.CylinderGeometry(0.31, 0.19, 1.05, 48), chrome, [0, -0.52, 0])
    add(mic, new THREE.TorusGeometry(0.2, 0.03, 12, 48), plain, [0, -1.03, 0], [Math.PI / 2, 0, 0])
    add(mic, new RoundedBoxGeometry(0.13, 0.3, 0.08, 4, 0.03), dark, [0, -0.3, 0.27], [-0.11, 0, 0])
    add(mic, new RoundedBoxGeometry(0.08, 0.1, 0.07, 4, 0.02), lit, [0, -0.24, 0.31], [-0.11, 0, 0])

    /* Map: what connects to what */
    const net = new THREE.Group()
    const nodes = [[-0.78, 0.5, 0.2], [0.72, 0.62, -0.25], [0.86, -0.42, 0.3], [-0.62, -0.66, -0.2], [0.05, 0.98, 0.25], [0.1, -0.98, 0.1]]
    add(net, new RoundedBoxGeometry(0.56, 0.56, 0.56, 6, 0.07), chrome)
    nodes.forEach((n, i) => {
        rod(net, [0, 0, 0], n, 0.035)
        if (i % 2) add(net, new THREE.SphereGeometry(0.2, 40, 28), plain, n)
        else add(net, new RoundedBoxGeometry(0.34, 0.34, 0.34, 5, 0.05), chrome, n, [0.3 * i, 0.5 + i, 0])
    })
    ;[[0, 4], [4, 1], [1, 2], [2, 5], [5, 3], [3, 0]].forEach(([a, b]) => rod(net, nodes[a], nodes[b], 0.016))

    /* Demo: a monitor mid-walkthrough */
    const mon = new THREE.Group()
    add(mon, new RoundedBoxGeometry(1.86, 1.3, 0.24, 6, 0.08), chrome, [0, 0.16, 0])
    add(mon, new RoundedBoxGeometry(1.3, 0.9, 0.3, 6, 0.1), chrome, [0, 0.16, -0.2])
    add(mon, new RoundedBoxGeometry(1.64, 1.08, 0.05, 4, 0.03), dark, [0, 0.16, 0.115])
    add(mon, new RoundedBoxGeometry(1.52, 0.1, 0.04, 3, 0.015), plain, [0, 0.6, 0.15])
    for (let i = 0; i < 5; i++) add(mon, new RoundedBoxGeometry(0.3, 0.055, 0.03, 3, 0.012), plain, [-0.6, 0.42 - i * 0.14, 0.15])
    for (let i = 0; i < 3; i++) add(mon, new RoundedBoxGeometry(1.06, 0.21, 0.05, 3, 0.03), i === 1 ? lit : plain, [0.21, 0.38 - i * 0.29, 0.15])
    const arrow = new THREE.Shape([[0, 0], [0, -0.44], [0.1, -0.35], [0.17, -0.51], [0.25, -0.475], [0.18, -0.32], [0.32, -0.32]].map(p => new THREE.Vector2(...p)))
    add(mon, new THREE.ExtrudeGeometry(arrow, { depth: 0.06, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 3 }), plain, [0.42, 0.1, 0.26])
    add(mon, new THREE.CylinderGeometry(0.1, 0.13, 0.36, 32), plain, [0, -0.64, -0.06])
    add(mon, new THREE.CylinderGeometry(0.46, 0.5, 0.07, 64), chrome, [0, -0.84, -0.06])

    /* Prove: a struck medal */
    const medal = new THREE.Group()
    add(medal, new THREE.CylinderGeometry(0.98, 0.98, 0.13, 128), chrome, [0, 0, 0], [Math.PI / 2, 0, 0])
    const reeds = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.03, 0.15), plain, 110)
    const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.026, 12, 8), plain, 96)
    const o = new THREE.Object3D()
    for (let i = 0; i < 110; i++) {
        const a = i / 110 * Math.PI * 2
        o.position.set(Math.cos(a) * 0.985, Math.sin(a) * 0.985, 0)
        o.rotation.set(0, 0, a)
        o.updateMatrix()
        reeds.setMatrixAt(i, o.matrix)
    }
    for (let i = 0; i < 96; i++) {
        const a = (i % 48) / 48 * Math.PI * 2
        o.position.set(Math.cos(a) * 0.8, Math.sin(a) * 0.8, i < 48 ? 0.07 : -0.07)
        o.updateMatrix()
        beads.setMatrixAt(i, o.matrix)
    }
    medal.add(reeds, beads)
    const tick = new THREE.Shape([[-0.5, 0.02], [-0.34, 0.18], [-0.13, -0.05], [0.36, 0.44], [0.52, 0.28], [-0.13, -0.37]].map(p => new THREE.Vector2(...p)))
    const tickGeo = new THREE.ExtrudeGeometry(tick, { depth: 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.035, bevelSegments: 5 })
    for (const back of [0, 1]) {
        const face = new THREE.Group()
        add(face, new THREE.TorusGeometry(0.91, 0.045, 16, 128), plain, [0, 0, 0.06])
        add(face, new THREE.TorusGeometry(0.69, 0.014, 10, 128), plain, [0, 0, 0.07])
        add(face, tickGeo, plain, [0, 0, 0.07])
        face.rotation.y = back * Math.PI
        medal.add(face)
    }

    return {
        items: [
            wrap(mic, [['Who asks', [0.3, 0.75, 0.25]], ['Why now', [-0.38, 0.4, 0.2]], ['Blocker', [0.28, -0.1, 0.2]], ['Goal', [-0.15, -0.85, 0.12]], ['', [0, 0.95, 0]], ['', [0.2, -0.6, 0.15]]], [0.15, 0, -0.42]),
            wrap(net, [['CRM', nodes[0]], ['SSO', nodes[1]], ['Data', nodes[2]], ['Users', nodes[3]], ['Stays as is', nodes[4]], ['', [0.28, -0.28, 0.28]], ['', nodes[5]]], [0.1, 0.2, 0]),
            wrap(mon, [['Their data', [0.5, 0.45, 0.2]], ['Their words', [-0.7, 0.62, 0.15]], ['One path', [0.6, -0.1, 0.3]], ['No slides', [-0.6, -0.3, 0.15]], ['', [0.92, 0.78, 0]], ['', [0, -0.84, 0.4]]], [0.12, -0.1, 0]),
            wrap(medal, [['Criteria', [-0.55, 0.62, 0.1]], ['Owner', [0.66, 0.5, 0.1]], ['Date', [0.5, -0.62, 0.1]], ['Signed off', [-0.2, -0.3, 0.16]], ['', [-0.9, -0.2, 0.05]], ['', [0.05, 0.93, 0.05]]], [-0.12, 0, 0.12]),
        ],
        dispose() {
            bump.dispose()
            for (const g of [mic, net, mon, medal]) g.traverse(c => c.geometry?.dispose())
            for (const m of [chrome, plain, dark, lit]) m.dispose()
            reeds.dispose()
            beads.dispose()
        },
    }
}
