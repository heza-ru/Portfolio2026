import test from 'node:test'
import assert from 'node:assert/strict'
import { createAttention, doubt, pickLine, placeBar } from '../src/utils/attention.js'

const run = (att, input, frames = 90) => { let r; for (let i = 0; i < frames; i++) r = att.step(1 / 60, { height: 900, speed: 0, pointer: -1, ...input }); return r }

test('the section filling the screen wins, with little doubt', () => {
    const r = run(createAttention(3), { edges: [-900, 0, 900, 1800] })
    assert.equal(r.at, 1)
    assert.ok(r.a[1] > 0.95)
    assert.ok(Math.abs(r.a.reduce((x, y) => x + y) - 1) < 1e-9)
    assert.ok(r.doubt < 0.2)
})

test('on a border it doubts, keeps the current one, and the pointer decides', () => {
    const edges = [-495, 405, 1305]
    const att = createAttention(2)
    const r = run(att, { edges })
    assert.equal(r.at, 0)
    assert.ok(r.doubt > 0.95)
    assert.equal(run(att, { edges, pointer: 1 }).at, 1)
    assert.equal(run(att, { edges }).at, 1)
})

test('it is as fast at 120 frames a second as at 60', () => {
    const go = (fps) => { const att = createAttention(2); let r; for (let i = 0; i < fps / 5; i++) r = att.step(1 / fps, { edges: [-900, 0, 900], height: 900, speed: 0, pointer: -1 }); return r.a[1] }
    assert.ok(Math.abs(go(60) - go(120)) < 0.01)
})

test('the line follows what the visitor does', () => {
    const lines = [{ key: [1, 0] }, { key: [0, 1] }]
    assert.equal(pickLine([0, 0], lines), lines[0])
    assert.equal(pickLine([0, 1], lines), lines[1])
})

test('the bar avoids text but does not move for nothing', () => {
    const spots = [0, 500, 1000].map(x => ({ x, y: 800, w: 400, h: 60, bias: x === 500 ? 0 : 0.1 }))
    assert.equal(placeBar(spots, [], 2), 2)
    assert.equal(placeBar(spots, [{ left: 480, right: 900, top: 790, bottom: 870, weight: 2 }], 1), 0)
    assert.equal(doubt([1, 0]), 0)
})

test('on a phone it shrinks to the corner when it would hide text', () => {
    const spots = [{ x: 15, y: 592, w: 360, h: 60, bias: 0 }, { x: 318, y: 592, w: 60, h: 60, bias: 0.5 }]
    const heading = { left: 16, right: 374, top: 586, bottom: 612, weight: 2 }
    assert.equal(placeBar(spots, [heading], 0), 1)
    assert.equal(placeBar(spots, [], 1), 0)
})
