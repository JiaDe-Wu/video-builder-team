import { describe, expect, it } from 'vitest'
import { diffRuns } from '../board/diff'
import { FIXTURES, failedBoard, finishedBoard, runningBoard, scenario, startedBoard, troubleBoard, videoBoard } from './fixtures'

describe('the fixtures: one video run, simulated once', () => {
  it('the snapshot is the video team at work: 33 nodes in its 5 phases, its 14 experts, checks 6/12', () => {
    const r = runningBoard().run!
    expect(r.roles).toHaveLength(33)
    expect(r.phases.map((p) => p.key)).toEqual(['prep', 'development', 'preproduction', 'production', 'delivery'])
    expect(r.experts).toHaveLength(14)
    expect([r.tests.passed, r.tests.total]).toEqual([6, 12])
    expect(r.roles.filter((l) => l.status === 'running' || l.status === 'fixing').map((l) => l.key)).toEqual(['motion', 'sound'])
    expect(r.media.some((m) => m.kind === 'video')).toBe(true)
    expect(r).not.toHaveProperty('views')
    expect(r).not.toHaveProperty('delivery')
  })

  it('scenario() plays forward: one run, seq only grows, checks go 0 → 12, it ends done', () => {
    const steps = scenario()
    expect(steps.length).toBeGreaterThanOrEqual(8)
    expect([...new Set(steps.map((b) => b.run!.id))]).toEqual(['r1006a'])
    let seq = 0
    let at = 0
    for (const b of steps) {
      const max = Math.max(...b.run!.events.map((e) => e.seq))
      expect(max).toBeGreaterThanOrEqual(seq)
      expect(b.at).toBeGreaterThanOrEqual(at)
      seq = max
      at = b.at
      expect(b.runs[0].tests.passed).toBe(b.run!.tests.passed)
    }
    expect(steps[0].run!.tests.total).toBe(0)
    expect(steps[steps.length - 1].run!.tests.passed).toBe(12)
    const last = finishedBoard().run!
    expect(last.status).toBe('done')
    expect(last.roles.every((l) => ['merged', 'done', 'skipped'].includes(l.status))).toBe(true)
  })

  it('played forward, the run shows what the board animates: handoffs, merges, checks, send-backs, gates, red → green', () => {
    const steps = scenario()
    const diffs = steps.slice(1).map((b, i) => diffRuns(steps[i].run, b.run!, { at: b.at }))
    for (const d of diffs) expect(d.first).toBe(false)
    const kinds = new Set(diffs.flatMap((d) => d.fresh.map((e) => e.kind)))
    for (const k of ['handoff', 'merged', 'tests', 'bounce', 'conflict', 'violation', 'spawned', 'done', 'review', 'gate', 'approved', 'skipped'] as const) expect(kinds.has(k)).toBe(true)
    expect(diffs.flatMap((d) => d.flips).filter((f) => f.from === 'fail' && f.to === 'pass').length).toBeGreaterThanOrEqual(8)
  })

  it('the other boards hold the states they are for', () => {
    expect(startedBoard().run!.roles.filter((l) => l.status === 'running').map((l) => l.key)).toEqual(['prep'])
    expect(startedBoard().run!.media).toEqual([])
    const gate = videoBoard('gate').run!
    expect(gate.roles.filter((l) => l.gate === 'pending').map((l) => l.key)).toEqual(['script-review'])
    expect(gate.status).toBe('gating')
    expect(videoBoard('none').run!.media).toEqual([])
    expect(new Set(troubleBoard().run!.roles.map((l) => l.status))).toEqual(new Set(['merged', 'done', 'skipped', 'stalled', 'awaiting_approval', 'queued', 'waiting']))
    expect(failedBoard().run!.status).toBe('failed')
    expect(FIXTURES.empty().run).toBeNull()
    expect(FIXTURES.multi().runs).toHaveLength(3)
  })
})
