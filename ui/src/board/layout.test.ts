import { describe, expect, it } from 'vitest'
import { runningBoard } from '../test/fixtures'
import { NODE_H, NODE_W, RUN, TESTS, anchorBox, bez, headX, layoutGraph, measure, particlePath, pointAt, stagesOf, visibleGraph, type Pt } from './layout'

// the board as the page draws it: the run's phases and experts, the roles that sit this run out left out
const run = runningBoard().run!
const shown = visibleGraph(run.roles, run.edges)
const lay = layoutGraph(shown.roles, shown.edges, { phases: run.phases, experts: run.experts })

const inside = (p: Pt, key: string, pad = 0) => {
  const n = lay.nodes.get(key)!
  return Math.abs(p.x - n.x) < NODE_W / 2 + pad && Math.abs(p.y - n.y) < NODE_H / 2 + pad
}

describe('stagesOf', () => {
  it('puts parallel roles in one column and every role after what it waits for, phase by phase', () => {
    const st = stagesOf(shown.roles, shown.edges, run.phases)
    expect(st.get('prep')).toBe(0)
    expect(st.get('audience')).toBe(1)
    expect(new Set(['route-misdirect', 'route-analogy', 'route-presence'].map((k) => st.get(k)))).toEqual(new Set([2])) // the three 1.2 directions side by side
    expect(st.get('form')).toBe(3)
    expect(st.get('motion')).toBe(st.get('sound')) // Production: picture and sound in parallel
    expect(st.get('edit')).toBe(st.get('motion')! + 1)
    for (const r of shown.roles) for (const d of r.depends_on) expect(st.get(r.key)!).toBeGreaterThan(st.get(d)!)
    const rank = new Map(run.phases.map((p, i) => [p.key, i]))
    for (const a of shown.roles) for (const b of shown.roles) if (rank.get(a.phase)! < rank.get(b.phase)!) expect(st.get(a.key)!).toBeLessThan(st.get(b.key)!)
  })

  it('survives a cycle and an edge to an unknown role', () => {
    const roles = [
      { key: 'a', depends_on: ['b'] },
      { key: 'b', depends_on: ['a'] },
      { key: 'c', depends_on: ['zz'] },
    ]
    const s = stagesOf(roles, [['a', 'b'], ['b', 'a'], ['zz', 'c']])
    expect([...s.keys()].sort()).toEqual(['a', 'b', 'c'])
  })
})

describe('layoutGraph', () => {
  it('places every role that takes part once, in stage columns, with no two nodes overlapping', () => {
    expect(lay.nodes.size).toBe(31) // 33 nodes, Beat timing and Reading timing sit this run out
    expect(lay.nodes.has('beats')).toBe(false)
    const nodes = [...lay.nodes.values()]
    for (const a of nodes)
      for (const b of nodes) {
        if (a === b) continue
        expect(Math.abs(a.x - b.x) >= NODE_W || Math.abs(a.y - b.y) >= NODE_H).toBe(true)
      }
    for (let i = 1; i < lay.stages.length; i++) expect(lay.stages[i].x).toBeGreaterThan(lay.stages[i - 1].x + NODE_W)
  })

  it('draws every dependency as an edge from the upstream right side to the downstream left side', () => {
    expect(lay.edges).toHaveLength(shown.edges.length)
    for (const e of lay.edges) {
      const a = lay.nodes.get(e.from)!
      const b = lay.nodes.get(e.to)!
      const info = measure(e.path)
      expect(pointAt(info, 0)).toEqual({ x: a.x + NODE_W / 2, y: a.y })
      const end = pointAt(info, 1)
      expect(end.x).toBeCloseTo(b.x - NODE_W / 2)
      expect(end.y).toBeCloseTo(b.y)
      expect(e.d.startsWith('M')).toBe(true)
    }
  })

  it('gives a team with many stages a wider graph instead of overlapping columns', () => {
    expect(lay.stages.length).toBeGreaterThan(20)
    expect(lay.width).toBeGreaterThan(3000) // TeamGraph lets a graph this wide scroll sideways
    for (let i = 1; i < lay.stages.length; i++) expect(lay.stages[i].x - lay.stages[i - 1].x).toBeGreaterThanOrEqual(NODE_W + 20)
    expect(lay.station.x).toBeGreaterThan(lay.nodes.get('retro')!.x + NODE_W / 2)
    const small = layoutGraph([{ key: 'a', depends_on: [] }, { key: 'b', depends_on: ['a'] }], [['a', 'b']])
    expect(small.width).toBe(1320) // a team that fits keeps its size
  })

  it('tall enough for the list of experts under the orchestrator', () => {
    expect(lay.orch).not.toBeNull()
    const many = Array.from({ length: 40 }, (_, i) => ({ key: `vdlc-${i}` })) // a long list: the graph grows for it
    expect(layoutGraph(shown.roles, shown.edges, { phases: run.phases, experts: many }).rail.y).toBeGreaterThan(lay.rail.y)
  })

  it('routes the edges that skip the Voice Director around it', () => {
    for (const e of lay.edges.filter((g) => g.from === 'g2-pack' && ['motion', 'sound'].includes(g.to))) {
      const info = measure(e.path)
      for (let t = 0; t <= 1; t += 0.01) expect(inside(pointAt(info, t), 'voice', 4)).toBe(false)
    }
  })
})

describe('particle routes', () => {
  const head = headX(lay, run.merges)

  it('the head of the run branch is the newest successful merge', () => {
    expect(head).toBe(lay.mergeX.get('sound'))
  })

  it('a merge goes down its own lane to the rail; a test run along the rail to the station', () => {
    const merge = measure(particlePath(lay, 'motion', RUN, head)!)
    expect(pointAt(merge, 1)).toEqual({ x: lay.mergeX.get('motion'), y: lay.rail.y })
    const tests = measure(particlePath(lay, RUN, TESTS, head)!)
    expect(pointAt(tests, 0).y).toBe(lay.rail.y)
    expect(pointAt(tests, 1)).toEqual({ x: lay.station.x - lay.station.r, y: lay.rail.y })
  })

  it('a bounce runs the merge route backwards: station → rail → the role', () => {
    const b = measure(particlePath(lay, TESTS, 'sound', head)!)
    expect(pointAt(b, 0)).toEqual({ x: lay.station.x - lay.station.r, y: lay.rail.y })
    const fe = lay.nodes.get('sound')!
    const end = pointAt(b, 1)
    expect(end.x).toBeCloseTo(fe.x + NODE_W / 2)
    expect(end.y).toBeCloseTo(fe.y)
  })

  it('a handoff follows its edge; a blip has no route', () => {
    expect(particlePath(lay, 'audience', 'facts', head)).toBe(lay.edges.find((e) => e.from === 'audience' && e.to === 'facts')!.path)
    expect(particlePath(lay, 'sound', 'sound', head)).toBeNull()
    expect(anchorBox(lay, 'sound', head)).toMatchObject({ w: NODE_W, h: NODE_H })
    expect(anchorBox(lay, TESTS, head)).toMatchObject({ x: lay.station.x, y: lay.station.y })
  })

  it('bez and pointAt agree at the ends', () => {
    const seg = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 20, y: 10 },
      { x: 30, y: 10 },
    ] as const
    expect(bez(seg, 0)).toEqual({ x: 0, y: 0 })
    expect(bez(seg, 1)).toEqual({ x: 30, y: 10 })
    const info = measure([seg])
    expect(info.total).toBeGreaterThan(30)
    expect(pointAt(info, 0.5).x).toBeCloseTo(15, 0)
  })
})

describe('visibleGraph', () => {
  it('leaves out a role that sits the run out and keeps the waits that went through it', () => {
    const roles = [
      { key: 'script', depends_on: [] },
      { key: 'beats', depends_on: ['script'], status: 'skipped' },
      { key: 'readthrough', depends_on: ['script'] },
      { key: 'g1-pack', depends_on: ['beats', 'readthrough'] },
    ]
    const g = visibleGraph(roles, [['script', 'beats'], ['script', 'readthrough'], ['beats', 'g1-pack'], ['readthrough', 'g1-pack']])
    expect(g.roles.map((r) => r.key)).toEqual(['script', 'readthrough', 'g1-pack'])
    expect([...g.roles.find((r) => r.key === 'g1-pack')!.depends_on].sort()).toEqual(['readthrough', 'script'])
    expect(g.edges).toContainEqual(['script', 'g1-pack'])
    expect(g.edges.some(([a, b]) => a === 'beats' || b === 'beats')).toBe(false)
    expect(visibleGraph(roles.slice(0, 1), []).roles).toHaveLength(1) // nothing skipped: as it is
  })
})
