/**
 * The ways into the board, as the page URL carries them (a link can open any of them; the run picked on the board
 * rewrites the current entry):
 *
 *   /apps/video-builder-team                         the board: the newest active run, else the newest
 *     ?run=<id>                              that run
 *     &phase=<prep|development|…>            …a phase of the run picked out (a finished run: its replay paused where it
 *                                            began); a key the run does not have is dropped on the board
 *     &gate=<role> / &role=<role>            …the team graph focused on that role (its gate)
 *     &at=<seconds>                          …a finished run's replay, paused that many seconds after its start
 *     &replay=<speed>                        …its replay, playing at that speed
 *     &focus=signoff|tests|cost|lanes        …its sign-off sheet, its checks, its counters, its lanes
 *   ?new=1                                   the New requirement form open
 *
 * `view=board` (links from before) is taken and dropped.
 */

export type BoardFocus = 'signoff' | 'tests' | 'cost' | 'lanes'
export type BoardEntry = { run?: string; gate?: string; role?: string; phase?: string; at?: number; replay?: number; focus?: BoardFocus; new?: boolean }

const RID = /^r[0-9a-z]{4,12}$/
const ROLE = /^[a-z][a-z0-9-]{0,23}$/
/** A phase key of the team file's shape: the board keeps it only when its run has that phase. */
const PHASE = /^[a-z][a-z0-9_-]{0,31}$/
const FOCUS: readonly string[] = ['signoff', 'tests', 'cost', 'lanes']
const seconds = (x: string | null) => {
  const n = Number(x ?? 'x')
  return x !== null && x !== '' && Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined
}

export function parseEntry(search: string): BoardEntry {
  const q = new URLSearchParams(search)
  const v: BoardEntry = {}
  const run = q.get('run') ?? ''
  if (RID.test(run)) v.run = run
  if (v.run) {
    for (const k of ['gate', 'role'] as const) {
      const x = q.get(k) ?? ''
      if (ROLE.test(x)) v[k] = x
    }
    const phase = q.get('phase') ?? ''
    if (PHASE.test(phase)) v.phase = phase
    const at = seconds(q.get('at'))
    if (at !== undefined) v.at = at
    const replay = Number(q.get('replay'))
    if ([10, 30, 60, 120].includes(replay)) v.replay = replay
    const focus = q.get('focus') ?? ''
    if (FOCUS.includes(focus)) v.focus = focus as BoardFocus
  }
  if (q.get('new')) v.new = true
  return v
}

export function searchOf(v: BoardEntry): string {
  const q = new URLSearchParams()
  for (const k of ['run', 'phase', 'gate', 'role', 'at', 'replay', 'focus'] as const) {
    const x = v[k]
    if (x !== undefined) q.set(k, String(x))
  }
  if (v.new) q.set('new', '1')
  const s = q.toString()
  return s ? `?${s}` : ''
}
