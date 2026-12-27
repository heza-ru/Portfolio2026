/** Dark to bright. Shared by the hero portrait, the contact waves and the expressions. */
export const RAMP = ' .:-=+*#%@'

/** One row of glyphs, white on transparent; column n is RAMP[n]. */
export async function drawGlyphAtlas(cellW, cellH) {
    const font = `bold ${Math.round(cellH * 0.92)}px "IBM Plex Mono", monospace`
    await Promise.race([
        document.fonts?.load(font, RAMP).catch(() => {}),
        new Promise(r => setTimeout(r, 1500)),
    ])
    const canvas = document.createElement('canvas')
    canvas.width = cellW * RAMP.length
    canvas.height = cellH
    const ctx = canvas.getContext('2d')
    ctx.font = font
    ctx.fillStyle = '#fff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (let i = 0; i < RAMP.length; i++) ctx.fillText(RAMP[i], (i + 0.5) * cellW, cellH * 0.54)
    return canvas
}
