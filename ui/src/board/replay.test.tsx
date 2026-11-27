import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import type { Board, RunDetail, TeamEvent } from '../types'
import { apiCalls, setApiRoutes } from '../test/stubs/app-sdk'
import { clone, finishedBoard, replayRecord, runningBoard } from '../test/fixtures'
import { TeamPage } from '../main'
import { pickSpeed } from './Replay'
import { replayAt, replaySpan } from './timeline'

const API = '/api/apps/video-builder-team'

/** The finished video run (fixtures/replay-video.json): Kickoff at 881 s, Script lock at 2054 s, Greenlight at 4447 s, Sign-off at 8360 s;
 * the Voice Director's first merge clashes at 4903 s, MIX-2 sends the Composer and Sound Designer back at 5611 s, SHOT-3 sends the Motion Designer back at 5911 s. */
const rec = (): { run: RunDetail; events: TeamEvent[] } => replayRecord()
const at = (dt: number) => {
  const { run, events } = rec()
  return replayAt(run, events, replaySpan(run, events).start + dt)
}
const lane = (r: RunDetail, key: string) => r.roles.find((l) => l.key === key)!

/** A board whose run is the finished one, with its events served for the replay. */
function serveFinished(): RunDetail {
  const { run, events } = rec()
  const board = finishedBoard() as Board
  setApiRoutes({
    [`GET ${API}/board*`]: () => clone(board),
    [`GET ${API}/runs/${run.id}/events`]: () => ({ run: run.id, events }),
  })
  return run
}

describe('replay: a finished run played again from its record', () => {
  test('the run spans its record; the speed plays it in about a minute and a half', () => {
    const { run, events } = rec()
    const sp = replaySpan(run, events)
    expect(Math.round(sp.end - sp.start)).toBe(8724)
    expect(pickSpeed(8724)).toBe(120)
    expect(pickSpeed(458)).toBe(10)
    expect(pickSpeed(4664)).toBe(60)
  })

  test('at the Kickoff gate: the Kickoff pack waits for the person, nothing after it has started', () => {
    const r = at(890)
    expect(r.status).toBe('gating')
    expect(r.ended_at).toBeNull()
    expect(lane(r, 'g0-pack')).toMatchObject({ status: 'merged', gate: 'pending' })
    expect(['script', 'readthrough', 'arc', 'motion', 'export'].map((k) => lane(r, k).status)).toEqual(Array(5).fill('waiting'))
    expect(r.tests.total).toBe(0) // the checks come with the shot contract, later
    expect(r.merges).toHaveLength(8)
    expect(r.signoff).toBeNull()
  })

  test('a member the approved plan leaves out is in the flow until its "skipped" event, then out with the reason', () => {
    expect(lane(at(1100), 'beats').status).toBe('waiting')
    const after = lane(at(1130), 'beats')
    expect([after.status, after.summary]).toEqual(['skipped', 'This film uses read-through timing'])
  })

  test('the checks are what the last run of them before t left: 4 of 12 once the shot contract is in', () => {
    const r = at(3330)
    expect([r.tests.passed, r.tests.total]).toEqual([4, 12])
    expect(r.tests.cases.filter((c) => c.status === 'fail').map((c) => c.ac)).toEqual(['SUB-1', 'SHOT-1', 'SHOT-2', 'SHOT-3', 'SHOT-4', 'MIX-1', 'MIX-2', 'CUT-1'])
    expect(r.tests.history).toHaveLength(1)
  })

  test('a merge that clashes, and a check that fails, each send a member to a second round', () => {
    expect(lane(at(4920), 'voice')).toMatchObject({ status: 'fixing', attempt: 2, doing: 'Resolve the merge conflict' })
    const r = at(5620)
    expect(lane(r, 'sound')).toMatchObject({ status: 'fixing', attempt: 2, doing: 'Fix MIX-2' })
    expect(lane(r, 'sound').agent?.elapsed_s).toBeGreaterThan(0)
    expect(lane(r, 'motion')).toMatchObject({ status: 'running', attempt: 1 })
    expect(r.status).toBe('running')
  })

  test("a member's credits show once its last round is over; the run's are the sum of those so far", () => {
    const { run } = rec()
    const r = at(5620)
    expect(lane(r, 'prep').credits).toBe(lane(run, 'prep').credits)
    expect(lane(r, 'sound').credits).toBeNull() // merged once, but MIX-2 sent it back for a second round
    expect(lane(r, 'motion').credits).toBeNull() // still working
    expect(at(2).credits).toBeNull()
  })

  test('the knowledge lookups show up when they happened', () => {
    expect(at(10).knowledge.hits).toHaveLength(0)
    expect(at(400).knowledge.hits).toHaveLength(1)
  })

  test('at the end the board is the run as it finished', () => {
    const { run } = rec()
    const r = at(100_000)
    expect(r.status).toBe(run.status)
    expect(r.tests.passed).toBe(run.tests.passed)
    expect(r.roles.map((l) => l.status)).toEqual(run.roles.map((l) => l.status))
  })

  test('a way into the board opens the run and starts its replay at the speed asked for', async () => {
    const run = serveFinished()
    render(<TeamPage pollMs={60_000} entry={{ run: run.id, replay: 30 }} />)
    // a 33-node board to draw: on a loaded machine the bar takes longer than the default second
    const bar = await screen.findByRole('group', { name: 'Replay' }, { timeout: 4000 })
    expect(apiCalls.some((c) => c.path === `${API}/board?run=${run.id}`)).toBe(true)
    await waitFor(() => expect(within(bar).getByRole('radio', { name: '30×' }).getAttribute('aria-checked')).toBe('true'), { timeout: 4000 })
  }, 15_000)

  test('a way in at a moment of a finished run: its replay, paused there; at a phase: paused where it began, the phase picked out', async () => {
    const run = serveFinished()
    const { unmount } = render(<TeamPage pollMs={60_000} entry={{ run: run.id, role: 'script-review', at: 2100 }} />)
    const bar = await screen.findByRole('group', { name: 'Replay' }, { timeout: 4000 })
    await waitFor(() => expect(within(bar).getByRole('button', { name: 'Play' })).toBeInTheDocument(), { timeout: 4000 }) // paused
    expect(bar).toHaveTextContent('35:00 /')
    expect(screen.getByText('Script Reviewer', { selector: '.kt-focuschip, .kt-focuschip *' })).toBeInTheDocument()
    unmount()
    render(<TeamPage pollMs={60_000} entry={{ run: run.id, phase: 'preproduction' }} />)
    const bar2 = await screen.findByRole('group', { name: 'Replay' }, { timeout: 4000 })
    await waitFor(() => expect(bar2).toHaveTextContent('37:18 /'), { timeout: 4000 }) // Intensity curve, its first role, was set to work 2238 s in
    expect(screen.getByTestId('kt-phasebar')).toHaveTextContent('2 Pre-production · 7 roles · Gates Greenlight')
  }, 60_000)

  test('a way in at a gate looks at that role; one for New requirement opens the form', async () => {
    const board = runningBoard() as Board
    setApiRoutes({ [`GET ${API}/board*`]: () => clone(board) })
    const { unmount } = render(<TeamPage pollMs={60_000} entry={{ run: board.run!.id, gate: 'g2-pack' }} />)
    expect(await screen.findByText('Greenlight pack', { selector: '.kt-focuschip, .kt-focuschip *' })).toBeInTheDocument()
    unmount()
    render(<TeamPage pollMs={60_000} entry={{ new: true }} />)
    expect(await screen.findByRole('form', { name: 'Give the agent team a requirement' })).toBeInTheDocument()
  })

  test('the board replays a finished run: no write actions while it plays, back to the record on exit', async () => {
    const user = userEvent.setup()
    const run = serveFinished()
    const { events } = rec()
    render(<TeamPage pollMs={60_000} />)
    await user.click(await screen.findByRole('button', { name: '▶ Replay' }, { timeout: 4000 }))
    const bar = await screen.findByRole('group', { name: 'Replay' }, { timeout: 4000 })
    expect(apiCalls.some((c) => c.method === 'GET' && c.path.endsWith(`/runs/${run.id}/events`))).toBe(true)
    expect(within(bar).getByRole('radio', { name: '120×' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.queryByRole('button', { name: 'New requirement' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Remove this run from the list' })).toBeNull()

    await user.click(within(bar).getByRole('button', { name: 'Pause' }))
    const sp = replaySpan(run, events)
    fireEvent.change(within(bar).getByRole('slider', { name: 'Replay position' }), { target: { value: String(Math.round(sp.start + 2100)) } })
    expect(await within(bar).findByText(/^35:00 \/ 2:25:24$/)).toBeTruthy()
    const gate = await screen.findByTestId('kt-gate')
    expect(within(gate).getByText('✓ Approve')).toBeTruthy()
    expect(within(gate).queryByRole('button')).toBeNull() // a replay's gate is a picture, not a decision
    expect(screen.queryByTestId('kt-sign')).toBeNull()

    await user.click(within(bar).getByRole('button', { name: 'Exit replay' }))
    expect(screen.queryByRole('group', { name: 'Replay' })).toBeNull()
    expect(await screen.findByRole('button', { name: 'New requirement' })).toBeTruthy()
    expect(screen.queryByTestId('kt-gate')).toBeNull()
  }, 60_000)
})
