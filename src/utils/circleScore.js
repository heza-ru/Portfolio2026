/** Scores a freehand circle 0 to 100, with the same weights as Cirkle:
 *  roundness 55%, closing the loop 30%, steadiness 15%. */
export function scoreCircle(points) {
    const n = points.length
    if (n < 12) return null
    let length = 0
    let cx = 0, cy = 0
    for (let i = 1; i < n; i++) {
        const [ax, ay] = points[i - 1], [bx, by] = points[i]
        const seg = Math.hypot(bx - ax, by - ay)
        /* weight by distance so slow stretches, which have more points, don't pull the centre */
        cx += seg * (ax + bx) / 2
        cy += seg * (ay + by) / 2
        length += seg
    }
    if (!length) return null
    cx /= length
    cy /= length

    const radii = points.map(([x, y]) => Math.hypot(x - cx, y - cy))
    const r = radii.reduce((a, b) => a + b, 0) / n
    if (r < 1) return null

    /* total signed turn around the centre; a full loop is 1 */
    let turn = 0
    let wobble = 0
    for (let i = 1; i < n; i++) {
        let a = Math.atan2(points[i][1] - cy, points[i][0] - cx) - Math.atan2(points[i - 1][1] - cy, points[i - 1][0] - cx)
        if (a > Math.PI) a -= 2 * Math.PI
        if (a < -Math.PI) a += 2 * Math.PI
        turn += a
        wobble += Math.abs(radii[i] - radii[i - 1])
    }
    turn = Math.abs(turn) / (2 * Math.PI)

    const clamp = v => Math.max(0, Math.min(1, v))
    const spread = Math.sqrt(radii.reduce((a, v) => a + (v - r) ** 2, 0) / n) / r
    const gap = Math.hypot(points[n - 1][0] - points[0][0], points[n - 1][1] - points[0][1])
    const round = clamp(1 - spread * 4)
    const closed = clamp(1 - (gap / length) * 8) * clamp(1 - Math.abs(1 - turn) * 2)
    const steady = clamp(1 - (wobble / length) * 2.5)

    return {
        /* a scribble that never goes round can't score on steadiness alone */
        score: Math.round(100 * (0.55 * round + 0.3 * closed + 0.15 * steady) * clamp(turn * 1.25)),
        cx, cy, r,
    }
}
