import * as THREE from 'three'
import { RAMP, drawGlyphAtlas } from '../utils/glyphs'

/**
 * Draws a scene as glyphs. The scene renders once into a texture; a full-screen
 * pass then picks one glyph per cell from its brightness. Inside the lens the
 * untouched render shows through, cut along cell edges.
 */
export async function createAsciiPass(renderer, { cellW, cellH, samples, sceneScale }) {
    const pr = renderer.getPixelRatio()
    const cell = new THREE.Vector2(Math.round(cellW * pr), Math.round(cellH * pr))
    const atlas = new THREE.CanvasTexture(await drawGlyphAtlas(cell.x, cell.y))
    atlas.minFilter = atlas.magFilter = THREE.NearestFilter
    atlas.generateMipmaps = false

    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples })
    const material = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
            uScene: { value: target.texture },
            uAtlas: { value: atlas },
            uRes: { value: new THREE.Vector2() },
            uCell: { value: cell },
            uLens: { value: new THREE.Vector3() },   // x, y, radius in device px, origin bottom-left
        },
        vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `
            uniform sampler2D uScene, uAtlas;
            uniform vec2 uRes, uCell;
            uniform vec3 uLens;
            const vec3 PAPER = vec3(0.941, 0.929, 0.910);
            const vec3 INK = vec3(0.039);

            vec4 shade(vec2 px) {
                vec4 c = texture2D(uScene, px / uRes);
                return vec4(linearToOutputTexel(vec4(toneMapping(c.rgb), 1.0)).rgb, c.a);
            }
            float light(vec2 px) {
                vec4 c = shade(px);
                return dot(c.rgb, vec3(0.299, 0.587, 0.114)) * c.a;
            }

            void main() {
                vec2 id = floor(gl_FragCoord.xy / uCell);
                vec2 mid = (id + 0.5) * uCell;

                if (distance(mid, uLens.xy) < uLens.z) {
                    vec4 c = shade(gl_FragCoord.xy);
                    gl_FragColor = vec4(mix(INK, c.rgb, c.a), 1.0);
                    return;
                }

                vec2 q = uCell * 0.25;
                float l = 0.2 * (light(mid) + light(mid + q) + light(mid - q)
                    + light(mid + vec2(q.x, -q.y)) + light(mid + vec2(-q.x, q.y)));
                /* The bust is pale all over, so brightness alone fills every cell with
                   the densest glyph. Exaggerate how each cell differs from its
                   surroundings (folds, eyes, jaw), then spread the tones out. */
                vec2 far = uCell * vec2(6.0, 4.0);
                float around = 0.25 * (light(mid + vec2(far.x, 0.0)) + light(mid - vec2(far.x, 0.0))
                    + light(mid + vec2(0.0, far.y)) + light(mid - vec2(0.0, far.y)));
                float solid = shade(mid).a;
                l = smoothstep(0.3, 1.0, l + (l - around) * 1.6 * step(0.05, around));
                l = max(l, 0.12 * solid);
                float n = floor(l * ${(RAMP.length - 0.01).toFixed(2)});
                vec2 uv = fract(gl_FragCoord.xy / uCell);
                float ink = texture2D(uAtlas, vec2((n + uv.x) / ${RAMP.length}.0, uv.y)).a;
                gl_FragColor = vec4(mix(INK, PAPER, ink * (0.32 + 0.68 * l)), 1.0);
            }
        `,
    })
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
    quad.frustumCulled = false
    const quadScene = new THREE.Scene().add(quad)
    const quadCamera = new THREE.Camera()

    return {
        lens: material.uniforms.uLens.value,
        resize() {
            const size = renderer.getDrawingBufferSize(material.uniforms.uRes.value)
            target.setSize(Math.round(size.x * sceneScale), Math.round(size.y * sceneScale))
        },
        render(scene, camera) {
            renderer.setRenderTarget(target)
            renderer.render(scene, camera)
            renderer.setRenderTarget(null)
            renderer.render(quadScene, quadCamera)
        },
        dispose() {
            target.dispose()
            atlas.dispose()
            material.dispose()
            quad.geometry.dispose()
        },
    }
}
