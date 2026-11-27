import { describe, expect, it } from 'vitest'
import type { Board, RunDetail, TeamEvent } from '../types'
import { clone, lane, runningBoard, setCase, withEvent } from '../test/fixtures'
import { LATE_S, MAX_ITEMS, bounceLabel, diffRuns, eventItem, handoffLabel, mergeKey } from './diff'

const run = (b: Board): RunDetail => b.run!
/** the snapshot's events end at seq 127: the next one is 128 */
const NEXT = 128

/** The fixture plus one new event at the snapshot's time. */
function plus(e: Parameters<typeof withEvent>[1], base: Board = runningBoard()): Board {
  return withEvent(clone(base), e)
}

describe('diffRuns', () => {
  it('treats the first snapshot as history: nothing animates', () => {
    const b = runningBoard()
    const d = diffRuns(null, run(b), { at: b.at })
    expect(d.first).toBe(true)
    expect(d.items).toEqual([])
    expect(d.flips).toEqual([])
    expect(d.flashes).toEqual([])
    expect(d.fresh).toEqual([])
    expect(d.merges).toEqual([])
  })

  it('finds nothing new in the same snapshot twice', () => {
    const b = runningBoard()
    const d = diffRuns(run(b), run(runningBoard()), { at: b.at })
    expect(d.first).toBe(false)
    expect(d.fresh).toEqual([])
    expect(d.items).toEqual([])
    expect(d.announce).toBeNull()
  })

  it('turns a new handoff into a particle along the edge from → to', () => {
    const prev = runningBoard()
    const next = plus({ kind: 'handoff', role: 'edit', from: 'sound', to: 'edit', text: 'Composer and Sound Designer hands the mix to Editor' })
    const d = diffRuns(run(prev), run(next), { at: next.at })
    expect(d.fresh.map((e) => e.seq)).toEqual([NEXT])
    expect(d.items).toEqual([expect.objectContaining({ key: `r1006a#${NEXT}`, kind: 'handoff', from: 'sound', to: 'edit', tone: 'handoff', shape: 'comet', label: 'the mix' })])
  })

  it('turns a bounce into a red particle from the checks to the role', () => {
    const prev = runningBoard()
    const next = plus({ kind: 'bounce', role: 'motion', from: 'tests', to: 'motion', text: 'SHOT-3 failed, sent back to Motion Designer' })
    const d = diffRuns(run(prev), run(next), { at: next.at })
    expect(d.items).toEqual([expect.objectContaining({ key: `r1006a#${NEXT}`, from: 'tests', to: 'motion', tone: 'bounce', prio: 3, label: 'SHOT-3' })])
  })

  it('sends a merge down to the run branch and a check run from the branch to the station, green only when all pass', () => {
    const prev = runningBoard()
    let next = plus({ kind: 'merged', role: 'motion', from: 'motion', to: 'run', text: "Motion Designer's branch merged into the run branch" })
    next = plus({ kind: 'tests', text: 'Checks 9/12' }, next)
    let d = diffRuns(run(prev), run(next), { at: next.at })
    expect(d.items.map((i) => [i.from, i.to, i.tone, i.label ?? null])).toEqual([
      ['motion', 'run', 'merge', null],
      ['run', 'tests', 'fail', '9/12'],
    ])
    d = diffRuns(run(prev), run(plus({ kind: 'tests', text: 'Checks 12/12: all green' })), { at: next.at })
    expect(d.items[0].tone).toBe('pass')
  })

  it('flashes the node red for a conflict (and the run branch) and for a violation', () => {
    const prev = runningBoard()
    let next = plus({ kind: 'conflict', role: 'sound', from: 'sound', to: 'run', text: 'Composer and Sound Designer merge conflict' })
    next = plus({ kind: 'violation', role: 'motion', text: 'Motion Designer changed tools/music.json, which is not its to change' }, next)
    const d = diffRuns(run(prev), run(next), { at: next.at })
    expect(d.flashes.map((f) => [f.target, f.tone, f.kind])).toEqual([
      ['sound', 'bad', 'conflict'],
      ['run', 'bad', 'conflict'],
      ['motion', 'bad', 'violation'],
    ])
    // they do not travel: a red cross on the node
    expect(d.items.map((i) => [i.from, i.to, i.shape])).toEqual([
      ['sound', 'sound', 'cross'],
      ['motion', 'motion', 'cross'],
    ])
  })

  it('flashes the station when the run turns all green, and every role when the run is done', () => {
    const prev = runningBoard()
    const green = runningBoard()
    for (const c of run(green).tests.cases) setCase(green, c.id, 'pass')
    let d = diffRuns(run(prev), run(green), { at: green.at })
    expect(d.flashes.map((f) => [f.target, f.tone])).toEqual([['tests', 'ok']])
    const done = clone(green)
    run(done).status = 'done'
    d = diffRuns(run(green), run(done), { at: done.at })
    expect(d.flashes.map((f) => f.target)).toEqual(run(done).roles.map((l) => l.key))
    expect(d.flashes.every((f) => f.tone === 'ok')).toBe(true)
    expect(d.announce).toBe('Run done')
  })

  it('flips a check whose status changed (red → green), and only that one', () => {
    const prev = runningBoard()
    const next = setCase(runningBoard(), 'mix.test.mjs#MIX-2', 'pass')
    const d = diffRuns(run(prev), run(next), { at: next.at })
    expect(d.flips).toEqual([{ id: 'mix.test.mjs#MIX-2', from: 'fail', to: 'pass' }])
    expect(d.announce).toContain('Checks 6/12 → 7/12')
  })

  it('reports lane status changes and new merges', () => {
    const prev = runningBoard()
    const next = runningBoard()
    lane(next, 'motion').status = 'merged'
    run(next).merges.push({ role: 'motion', sha: '0a6d3e1', at: next.at, status: 'merged', files: 3, note: null })
    const d = diffRuns(run(prev), run(next), { at: next.at })
    expect(d.lanes).toEqual([{ key: 'motion', from: 'running', to: 'merged' }])
    expect(d.merges).toEqual([mergeKey(run(next).merges[run(next).merges.length - 1])])
  })

  it('starts over (history again) for another run, after the page was hidden, or when the record went backwards', () => {
    const prev = runningBoard()
    const other = plus({ kind: 'handoff', from: 'sound', to: 'edit', role: 'edit' })
    run(other).id = 'r2'
    expect(diffRuns(run(prev), run(other), { at: other.at }).first).toBe(true)
    const next = plus({ kind: 'handoff', from: 'sound', to: 'edit', role: 'edit' })
    const hidden = diffRuns(run(prev), run(next), { at: next.at, resync: true })
    expect(hidden.first).toBe(true)
    expect(hidden.items).toEqual([])
    const shorter = runningBoard()
    run(shorter).events = run(shorter).events.slice(0, 10)
    expect(diffRuns(run(prev), run(shorter), { at: shorter.at }).first).toBe(true)
  })

  it('lists an old event as new but does not fly it', () => {
    const prev = runningBoard()
    const next = plus({ kind: 'handoff', from: 'sound', to: 'edit', role: 'edit', at: runningBoard().at - LATE_S - 5 })
    const d = diffRuns(run(prev), run(next), { at: next.at })
    expect(d.fresh).toHaveLength(1)
    expect(d.items).toEqual([])
  })

  it('caps one poll at MAX_ITEMS particles, keeping the important ones', () => {
    const prev = runningBoard()
    let next = clone(prev)
    for (let i = 0; i < MAX_ITEMS + 10; i++) next = withEvent(next, { kind: 'tool', role: 'motion', text: `Motion Designer: tool ${i}`, at: next.at - 10 + i * 0.1 })
    next = withEvent(next, { kind: 'bounce', role: 'sound', from: 'tests', to: 'sound', text: 'MIX-2 failed, sent back to Composer and Sound Designer' })
    const d = diffRuns(run(prev), run(next), { at: next.at })
    expect(d.items).toHaveLength(MAX_ITEMS)
    expect(d.items.some((i) => i.kind === 'bounce')).toBe(true)
    // still in time order
    expect(d.items.map((i) => i.t)).toEqual([...d.items.map((i) => i.t)].sort((a, b) => a - b))
  })
})

describe('particle labels: what a particle carries, read from its event', () => {
  it('names the handed-over output and the failing checks', () => {
    expect(handoffLabel('Producer hands Audience brief to Screenwriter')).toBe('Audience brief')
    expect(handoffLabel('Producer hands Script, timing to Editor')).toBe('Script, timing')
    expect(handoffLabel('Screenwriter started')).toBeNull()
    expect(bounceLabel('SHOT-3, SHOT-4 failed, sent back to Motion Designer')).toBe('SHOT-3, SHOT-4')
    expect(bounceLabel('SHOT-1, SHOT-2, SHOT-3 failed')).toBe('SHOT-1, SHOT-2…')
    expect(bounceLabel('Send back: Composer and Sound Designer')).toBeNull()
  })
})

describe('eventItem', () => {
  const b = runningBoard()
  const ctx = { roles: new Set(run(b).roles.map((l) => l.key)), tests: run(b).tests }
  const ev = (kind: string, more: Record<string, unknown> = {}) => ({ seq: 999, at: b.at, kind, role: null, text: '', from: null, to: null, ...more }) as Parameters<typeof eventItem>[0]

  it('blips the node for spawned, done, tool, committed', () => {
    expect(eventItem(ev('spawned', { role: 'sound' }), 'r', ctx)).toMatchObject({ from: 'orch', to: 'sound', tone: 'run', shape: 'comet' }) // dispatched by the orchestrator
    expect(eventItem(ev('done', { role: 'motion' }), 'r', ctx)).toMatchObject({ to: 'motion', tone: 'ok', shape: 'check' })
    expect(eventItem(ev('tool', { role: 'motion' }), 'r', ctx)).toMatchObject({ to: 'motion', shape: 'spark', prio: 0 })
    expect(eventItem(ev('committed', { role: 'motion' }), 'r', ctx)).toMatchObject({ to: 'motion', shape: 'spark' })
  })

  it('ignores roles that are not on the graph', () => {
    expect(eventItem(ev('spawned', { role: 'nobody' }), 'r', ctx)).toBeNull()
    expect(eventItem(ev('handoff', { from: 'nobody', to: 'edit' }), 'r', ctx)).toMatchObject({ from: 'edit', to: 'edit' })
  })
})

describe('structured event data wins over text parsing', () => {
  const ctx = { roles: new Set(['audience', 'script', 'sound']), tests: { at: null, command: '', cases: [], passed: 0, failed: 0, total: 0, history: [] } }
  const ev = (over: Partial<TeamEvent>): TeamEvent => ({ seq: 1, at: 1, kind: 'handoff', role: null, text: '', from: null, to: null, data: null, ...over })
  it('handoff label comes from data.carry, and the backend wording parses too', () => {
    expect(eventItem(ev({ kind: 'handoff', from: 'audience', to: 'script', text: 'Producer hands Audience brief to Screenwriter', data: { carry: 'Audience brief' } }), 'r', ctx)?.label).toBe('Audience brief')
    expect(eventItem(ev({ kind: 'handoff', from: 'audience', to: 'script', text: 'Producer hands Audience brief to Screenwriter' }), 'r', ctx)?.label).toBe('Audience brief')
  })
  it('check score and bounce cases come from data', () => {
    expect(eventItem(ev({ kind: 'tests', text: 'Checks', data: { passed: 3, total: 5 } }), 'r', ctx)?.label).toBe('3/5')
    expect(eventItem(ev({ kind: 'bounce', to: 'sound', text: 'Send back: Composer and Sound Designer', data: { cases: ['MIX-2'] } }), 'r', ctx)?.label).toBe('MIX-2')
  })
})
