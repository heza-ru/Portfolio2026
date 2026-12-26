import { RAMP } from '../../utils/glyphs'

export const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'

/* Treatments: 0 chrome, 1 glyphs, 2 negative, 3 engraving lines */
export const COMPOSITE = `
varying vec2 vUv;
uniform sampler2D uA, uB, uAtlas;
uniform vec2 uRes, uCell;
uniform float uR, uP, uTime, uGlitch, uSweep, uRow;
uniform int uSeq;
const vec3 PAPER = vec3(0.941, 0.929, 0.910);
const vec3 INK = vec3(0.039);

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

vec4 tex(int o, vec2 px) {
    vec4 c = o == 0 ? texture2D(uA, px / uRes) : texture2D(uB, px / uRes);
    vec3 x = c.rgb * 0.9;
    x = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
    return vec4(pow(x, vec3(1.0 / 2.2)), c.a);
}
float lum(int o, vec2 px) { vec4 c = tex(o, px); return dot(c.rgb, vec3(0.299, 0.587, 0.114)) * c.a; }

vec3 chrome(int o, vec2 px, float split) {
    float a = tex(o, px).a;
    vec3 c = vec3(lum(o, px + vec2(split, 0.0)), lum(o, px), lum(o, px - vec2(split, 0.0)));
    return mix(INK, max(INK, c * PAPER), max(a, step(0.001, split)));
}
vec3 glyphs(int o, vec2 px) {
    vec2 mid = (floor(px / uCell) + 0.5) * uCell;
    vec2 q = uCell * 0.25;
    float l = 0.25 * (lum(o, mid + q) + lum(o, mid - q) + lum(o, mid + vec2(q.x, -q.y)) + lum(o, mid + vec2(-q.x, q.y)));
    l = max(pow(l, 0.85), 0.14 * tex(o, mid).a);
    float n = floor(l * ${(RAMP.length - 0.01).toFixed(2)});
    vec2 uv = fract(px / uCell);
    float ink = texture2D(uAtlas, vec2((n + uv.x) / ${RAMP.length}.0, uv.y)).a;
    return mix(INK, PAPER, ink * (0.4 + 0.6 * l));
}
vec3 negative(int o, vec2 px) {
    float x = abs(px.x - uRes.x * 0.5) / uR;
    vec4 c = tex(o, px);
    float l = 1.0 - lum(o, px) * 0.92;
    /* the light behind it spills past the object, then dies away */
    return mix(INK, PAPER, mix(1.0 - smoothstep(0.95, 1.35, x), l, c.a));
}
vec3 engraved(int o, vec2 px) {
    float d = uCell.y * 0.11;
    float gx = lum(o, px + vec2(d, 0.0)) - lum(o, px - vec2(d, 0.0));
    float gy = lum(o, px + vec2(0.0, d)) - lum(o, px - vec2(0.0, d));
    return mix(INK, PAPER, smoothstep(0.1, 0.38, length(vec2(gx, gy))));
}

/* which object, which treatment, at each stage of a change */
ivec2 stage(int s) {
    if (s <= 0) return ivec2(0, 0);
    if (s >= 5) return ivec2(1, 0);
    if (uSeq == 0) return s == 1 ? ivec2(0, 1) : s == 2 ? ivec2(0, 2) : s == 3 ? ivec2(1, 3) : ivec2(1, 1);
    if (uSeq == 1) return s == 1 ? ivec2(0, 2) : s == 2 ? ivec2(0, 3) : s == 3 ? ivec2(1, 1) : ivec2(1, 2);
    return s == 1 ? ivec2(0, 3) : s == 2 ? ivec2(0, 1) : s == 3 ? ivec2(1, 2) : ivec2(1, 1);
}

void main() {
    vec2 px = vUv * uRes;
    float y = (px.y - uRes.y * 0.5) / uR;

    /* the middle goes first, then the cap, then the foot */
    float lag = abs(y) < 0.42 ? 0.0 : y > 0.0 ? 0.55 : 0.8;
    float k = clamp(uP * 5.85 - lag, 0.0, 5.0);
    ivec2 now = stage(int(floor(k + 0.0001)));

    float row = floor(px.y / uRow), beat = floor(uTime * 12.0);
    float r = hash(vec2(row, beat));
    float slip = step(0.62, r) * (hash(vec2(row + 9.0, beat)) - 0.5) * uGlitch;
    px.x += slip * uR;

    int mode = now.y;
    /* at rest a band of glyphs keeps passing through the metal */
    if (mode == 0 && abs(y - uSweep) < 0.17) mode = 1;

    vec3 c = mode == 0 ? chrome(now.x, px, abs(slip) * uR * 0.08)
        : mode == 1 ? glyphs(now.x, px)
        : mode == 2 ? negative(now.x, px)
        : engraved(now.x, px);
    gl_FragColor = vec4(c, 1.0);
}`

export const BLUR = `
varying vec2 vUv;
uniform sampler2D uMap;
uniform vec2 uStep;
uniform float uCut;
void main() {
    vec3 s = vec3(0.0);
    float w = 0.0;
    for (int i = -6; i <= 6; i++) {
        float g = exp(-float(i * i) * 0.07);
        s += max(texture2D(uMap, vUv + uStep * float(i)).rgb - uCut, 0.0) * g;
        w += g;
    }
    gl_FragColor = vec4(s / w, 1.0);
}`

export const FINAL = `
varying vec2 vUv;
uniform sampler2D uMap, uGlow;
void main() {
    vec2 e = smoothstep(vec2(0.0), vec2(0.12), vUv) * smoothstep(vec2(0.0), vec2(0.12), 1.0 - vUv);
    gl_FragColor = vec4(texture2D(uMap, vUv).rgb + texture2D(uGlow, vUv).rgb * 1.1 * e.x * e.y, 1.0);
}`
