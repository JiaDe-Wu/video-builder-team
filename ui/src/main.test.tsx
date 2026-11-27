import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import type { Board, RoutePick } from './types'
import { apiCalls, apiError, setApiRoutes } from './test/stubs/app-sdk'
import { clone, emptyBoard, multiRunBoard, runningBoard, setCase, withEvent } from './test/fixtures'
import { TeamPage, mostActive } from './main'

const BOARD = 'GET /api/apps/video-builder-team/board*'
const ROUTE = 'POST /api/apps/video-builder-team/route'
const RUNS = '/api/apps/video-builder-team/runs'
/** the snapshot's events end at seq 127: the next one is 128 */
const NEXT = 128
/** What POST /route answers: the video team, with one optional post Crew does not have yet. */
const videoPick = (): RoutePick => ({
  team: {
    file: 'team-video.json', name: 'Video Builder team', scope: 'video', keywords: ['short film'], priority: 50, fallback: false, official_stages: null,
    needs_source: false, starter: 'starters/video', source: null, agents: ['vdlc-line-producer', 'vdlc-producer'], stages: [], extra_stages: [], extra_note: '',
    roles: [
      { key: 'prep', title: 'Prep', phase: 'prep', stage: '0.1 Create project', aidlc_agent: 'vdlc-line-producer', member: 'vdlc-line-producer', icon: 'prep', assignment: '', gate: false, on_crew: true },
      { key: 'g0-pack', title: 'Kickoff pack', phase: 'development', stage: 'Gate G0 Kickoff', aidlc_agent: 'vdlc-line-producer', member: 'vdlc-line-producer', icon: 'prep', assignment: '', gate: true, on_crew: true },
      { key: 'screening', title: 'Screening', phase: 'delivery', stage: '4.2 Screening', aidlc_agent: 'vdlc-audience-panel', member: 'vdlc-audience-panel', icon: 'audience', assignment: '', gate: false, optional: true, on_crew: false },
    ],
  },
  matched: ['short film'], why: 'The requirement mentions "short film"', others: [], roster: [], teams: [],
})
const POLL = 25

/** A board route that serves *first* until `next()` switches it to *second*. */
function twoPhase(first: Board, second: Board) {
  let phase = 1
  setApiRoutes({ [BOARD]: () => clone(phase === 1 ? first : second) })
  return { next: () => (phase = 2) }
}

const lanes = () => screen.getAllByTestId('kt-lane')
const laneOf = (key: string) => lanes().find((l) => l.dataset.role === key)!
const particles = (c: HTMLElement) => c.querySelectorAll('.kt-p[data-src]')
const sleep = (ms: number) => act(() => new Promise<void>((r) => setTimeout(r, ms)))

function reduceMotion() {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('reduce'),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
}

describe('the board', () => {
  test('renders the production moment: 31 lanes, 6/12, the out-of-area edit, the conflict, the Editor waiting, the second round', async () => {
    setApiRoutes({ [BOARD]: () => runningBoard() })
    render(<TeamPage />)
    expect(await screen.findAllByTestId('kt-lane')).toHaveLength(31) // 33 nodes, two sit this run out
    expect(lanes().slice(0, 3).map((l) => l.dataset.role)).toEqual(['prep', 'audience', 'route-misdirect'])
    expect(screen.getByTestId('kt-tests-counter')).toHaveAccessibleName('Checks passed 6/12')
    expect(within(laneOf('motion')).getByRole('alert')).toHaveTextContent('Changed tools/music.json, which is not its to change')
    const conveyor = screen.getByTestId('kt-conveyor')
    expect(within(conveyor).getByText('tools/script.json').closest('.kt-belt-chip')).toHaveClass('is-conflict')
    expect(within(conveyor).getByText('1 conflict')).toBeInTheDocument()
    expect(within(laneOf('edit')).getByText('Waiting for Motion Designer, Composer and Sound Designer')).toBeInTheDocument()
    expect(within(laneOf('sound')).getByText('Round 2')).toBeInTheDocument()
    expect(within(laneOf('motion')).getByText('Editing compositions/shot-03.html')).toBeInTheDocument()
    expect(screen.getAllByTestId('kt-cell')).toHaveLength(12)
    expect(screen.getByTestId('kt-station')).toHaveAccessibleName('Checks 6/12')
    expect(within(screen.getByTestId('kt-graph')).getByRole('button', { name: /Composer and Sound Designer \(Fix MIX-2\): Fixing, round 2/ })).toBeInTheDocument()
    expect(apiCalls.filter((c) => !c.path.includes('/setup/'))[0].path).toBe('/api/apps/video-builder-team/board') // the setup panel's own status read is not the board's
  })

  test('the first snapshot does not animate; a new handoff after it flies along its edge', async () => {
    const first = runningBoard()
    const second = withEvent(runningBoard(), { kind: 'handoff', role: 'edit', from: 'sound', to: 'edit', text: 'Composer and Sound Designer hands the mix to Editor' })
    const p = twoPhase(first, second)
    const { container } = render(<TeamPage pollMs={POLL} />)
    await screen.findAllByTestId('kt-lane')
    await sleep(120) // several polls of the same snapshot
    expect(particles(container)).toHaveLength(0)
    expect(container.querySelectorAll('.kt-cell-face.is-flip, .kt-belt-chip.is-new, .kt-ev.is-new')).toHaveLength(0)
    p.next()
    // the new event is marked until the next poll (25 ms here): look for the mark first, then the particle, which stays
    // up for its whole flight (in this order the test does not depend on how loaded the machine is)
    await waitFor(() => expect(container.querySelector(`.kt-ev.is-new[data-seq="${NEXT}"]`)).not.toBeNull())
    await waitFor(() => expect(container.querySelector(`.kt-p[data-src="r1006a#${NEXT}"]`)).not.toBeNull(), { timeout: 4000 })
    expect(container.querySelector(`.kt-p[data-src="r1006a#${NEXT}"]`)).toHaveAttribute('data-kind', 'handoff')
  })

  test('a send-back flies red from the checks; a check going red → green flips', async () => {
    const second = withEvent(setCase(runningBoard(), 'mix.test.mjs#MIX-2', 'pass'), { kind: 'bounce', role: 'motion', from: 'tests', to: 'motion', text: 'SHOT-3 failed, sent back to Motion Designer' })
    const p = twoPhase(runningBoard(), second)
    const { container } = render(<TeamPage pollMs={POLL} />)
    await screen.findAllByTestId('kt-lane')
    const cell = () => container.querySelector('[data-case="mix.test.mjs#MIX-2"]')!
    expect(cell()).toHaveAttribute('data-status', 'fail')
    expect(cell().querySelector('.is-flip')).toBeNull()
    p.next()
    await waitFor(() => expect(cell()).toHaveAttribute('data-status', 'pass'))
    expect(cell().querySelector('.kt-cell-face.is-flip')).not.toBeNull()
    await waitFor(() => expect(container.querySelector(`.kt-p.is-bounce[data-src="r1006a#${NEXT}"]`)).not.toBeNull(), { timeout: 4000 })
    expect(screen.getByTestId('kt-tests-counter')).toHaveAccessibleName('Checks passed 7/12')
    expect(screen.getByTestId('kt-announce')).toHaveTextContent('Checks 6/12 → 7/12')
  })

  test('with reduced motion nothing flies or pulses, but the state still changes', async () => {
    reduceMotion()
    const second = withEvent(runningBoard(), { kind: 'handoff', role: 'edit', from: 'sound', to: 'edit', text: 'Composer and Sound Designer hands the mix to Editor' })
    const p = twoPhase(runningBoard(), second)
    const { container } = render(<TeamPage pollMs={POLL} />)
    await screen.findAllByTestId('kt-lane')
    expect(screen.getByTestId('kt-root')).toHaveAttribute('data-motion', 'reduce')
    p.next()
    expect(await within(screen.getByTestId('kt-feed')).findByText('Composer and Sound Designer hands the mix to Editor')).toBeInTheDocument()
    await sleep(150)
    expect(particles(container)).toHaveLength(0)
    expect(container.querySelector('.kt-node-halo[style]')).toBeNull()
  })

  test('New requirement previews the team, posts the requirement, then shows the new run', async () => {
    const user = userEvent.setup()
    setApiRoutes({ [BOARD]: () => runningBoard(), [ROUTE]: () => videoPick(), 'POST /api/apps/video-builder-team/runs': () => ({ run: 'r1007b' }) })
    render(<TeamPage pollMs={POLL} />)
    await screen.findAllByTestId('kt-lane')
    await user.click(screen.getByRole('button', { name: 'New requirement' }))
    // Team preview: who would take it, by the run's phases, and the member Crew does not have yet
    const pick = await screen.findByText(/Video Builder team/, { selector: '.kt-pick-team, .kt-pick-team *' })
    expect(pick.closest('[data-testid="kt-pick"]')).toHaveTextContent('0 Prep')
    expect(screen.getByTestId('kt-pick-unhired')).toHaveTextContent('Screening not added yet, sitting this run out')
    await user.type(screen.getByLabelText('Requirement for the agent team'), 'Make a 60-second opening film')
    await user.click(screen.getByRole('button', { name: 'Hand to the team' }))
    await waitFor(() => expect(apiCalls.find((c) => c.method === 'POST' && c.path === RUNS)).toEqual({ method: 'POST', path: RUNS, body: { requirement: 'Make a 60-second opening film' } }))
    await waitFor(() => expect(apiCalls.some((c) => c.method === 'GET' && c.path === '/api/apps/video-builder-team/board?run=r1007b')).toBe(true))
    expect(screen.queryByRole('form', { name: 'Give the agent team a requirement' })).toBeNull()
  })

  test('production settings: pick a style card and change the narration; they go out with the requirement, and untouched settings are left out', async () => {
    const user = userEvent.setup()
    const STYLES = {
      styles: [{ id: 'upbeat', name: 'Bright and upbeat', feel: 'Quick, bright', pace: '', look: '', sound: '', sample: 'vdlc-style-upbeat', world: 'brand-beat' }],
      voices: [{ speaker: 'zh_female_vv_uranus_bigtts', name: 'Natural female voice', for: 'General' }], aspects: ['16:9', '9:16'], purposes: [{ id: 'explain', name: 'Explain a technology, method or product' }], error: '',
      providers: [
        { id: 'polly', name: 'Amazon Polly (AWS, default)', egress: 'Narration text is sent to Amazon Polly in your own AWS account', needs: 'AWS credentials on this machine', default_speaker: 'Zhiyu', voices: [{ speaker: 'Zhiyu', name: 'Zhiyu', for: 'General' }] },
        { id: 'volc', name: 'Doubao Speech (Volcano Engine)', egress: 'Narration text is sent to the Volcano Engine (ByteDance) cloud service', needs: 'Your own key', default_speaker: 'v1', voices: [{ speaker: 'v1', name: 'Warm male voice' }] },
      ],
    }
    setApiRoutes({ [BOARD]: () => runningBoard(), [ROUTE]: () => videoPick(), 'GET /api/apps/video-builder-team/styles': () => STYLES, 'POST /api/apps/video-builder-team/runs': () => ({ run: 'r1007b' }) })
    render(<TeamPage pollMs={POLL} />)
    await screen.findAllByTestId('kt-lane')
    await user.click(screen.getByRole('button', { name: 'New requirement' }))
    await user.type(screen.getByLabelText('Requirement for the agent team'), 'Make an opening film')
    await user.click(await screen.findByRole('radio', { name: 'Style Bright and upbeat' }))
    await user.selectOptions(screen.getByLabelText('Purpose'), 'explain')
    // the first narration service is the default, and the egress warning is shown for it; picking another changes the warning
    expect(screen.getByTestId('kt-egress')).toHaveTextContent('Amazon Polly')
    await user.selectOptions(screen.getByLabelText('Voiceover service'), 'volc')
    expect(screen.getByTestId('kt-egress')).toHaveTextContent('Volcano Engine')
    await user.selectOptions(screen.getByLabelText('Voiceover service'), 'polly')
    await user.selectOptions(screen.getByLabelText('Aspect ratio'), '9:16')
    await user.click(screen.getByLabelText('Narration'))
    const cap = screen.getByLabelText('Length cap')
    await user.clear(cap)
    await user.type(cap, '400')
    expect(screen.getByTestId('kt-length-warn')).toHaveTextContent('Films longer than 3 minutes are untested')
    expect(screen.getByTestId('kt-length-warn')).toHaveTextContent('split it by chapter into several films')
    await user.clear(cap)
    await user.type(cap, '120')
    expect(screen.queryByTestId('kt-length-warn')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Hand to the team' }))
    await waitFor(() => expect(apiCalls.find((c) => c.method === 'POST' && c.path === RUNS)?.body).toEqual({ requirement: 'Make an opening film', settings: { purpose: 'explain', style: 'upbeat', aspect: '9:16', duration_cap_s: 120, narration: false, voice_provider: 'polly' } }))
  })

  test('final film card: specs, fact sources, for you to check; time split into machine and waiting on you', async () => {
    const b = runningBoard() as any
    b.run.kpi = 'film'
    b.run.wait_s = 600
    b.run.film = {
      at: 'x',
      film: { duration_s: 24.7, cap_s: 120, over_cap: false, lufs: -15.1, true_peak: -1.9, loudness_ok: true, peak_ok: true, size: [1920, 1080], aspect: '16:9', scenes: 6, narration: true, voice: 'v', style: 'heartfelt' },
      facts: { total: 11, usable: 9, cited: ['F-1', 'F-2'], cited_n: 2, lines_with_facts: 2, lines: 6, no_source: [], banned: ['F-2'], unknown: [], ok: false },
      unheard: ['Voiceover tone and pronunciation (nobody has listened)', 'Sound effects and score (nobody has listened)'],
    }
    setApiRoutes({ [BOARD]: () => b })
    render(<TeamPage pollMs={POLL} />)
    const card = await screen.findByTestId('kt-film')
    expect(card).toHaveTextContent('24.7')
    expect(card).toHaveTextContent('✓ Loudness -15.1 LUFS')
    expect(screen.getByTestId('kt-film-facts')).toHaveTextContent('⚠ 2 cited, 1 that should not be on screen')
    expect(card).toHaveTextContent('For you to check: Voiceover tone and pronunciation, Sound effects and score')
    expect(screen.getByTestId('kt-time-split')).toHaveTextContent('waiting on you 10:00')
  })

  test('cost card: what this run cost, and how much it saves against traditional production (assumptions)', async () => {
    const b = runningBoard() as any
    b.run.cost = { credits: 31.2, currency: '$', price: 0.04, spend: 1.25, minutes: 2.1, minutes_basis: 'actual film length', traditional: 2310, saved: 2309, saved_pct: 100,
      traditional_workdays: 10, machine_s: 2400, wait_s: 600, assumed: true, note: 'Calculated on assumptions' }
    setApiRoutes({ [BOARD]: () => b })
    render(<TeamPage pollMs={POLL} />)
    const card = await screen.findByTestId('kt-cost')
    expect(card).toHaveTextContent('$1')
    expect(card).toHaveTextContent('Traditional production about $2,310')
    expect(screen.getByTestId('kt-cost-saved')).toHaveTextContent('Saved $2,309 (100%)')
    expect(card).toHaveTextContent('Based on assumptions you can change')
  })

  test('examples: one click fills the box; it will not go out with the [brackets] still in', async () => {
    const user = userEvent.setup()
    setApiRoutes({ [BOARD]: () => runningBoard(), [ROUTE]: () => videoPick(), 'POST /api/apps/video-builder-team/runs': () => ({ run: 'r1007b' }) })
    render(<TeamPage pollMs={POLL} />)
    await screen.findAllByTestId('kt-lane')
    await user.click(screen.getByRole('button', { name: 'New requirement' }))
    await user.click(await screen.findByRole('button', { name: 'Explain a product or method' }))
    const box = screen.getByLabelText('Requirement for the agent team') as HTMLTextAreaElement
    expect(box.value).toContain('It must make four things clear')
    await user.click(screen.getByRole('button', { name: 'Hand to the team' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('replace the [brackets] with your own content')
    expect(apiCalls.some((c) => c.method === 'POST' && c.path === RUNS)).toBe(false)
  })

  test('a refused start shows why, and the form stays', async () => {
    const user = userEvent.setup()
    let ok = false
    setApiRoutes({
      [BOARD]: () => runningBoard(),
      'POST /api/apps/video-builder-team/runs': () => {
        if (!ok) throw apiError(409, 'busy', 'A run is already going')
        return { run: 'r1007b' }
      },
    })
    render(<TeamPage />)
    await screen.findAllByTestId('kt-lane')
    await user.click(screen.getByRole('button', { name: 'New requirement' }))
    await user.type(screen.getByLabelText('Requirement for the agent team'), 'A 90-second explainer film for the sales team')
    await user.click(screen.getByRole('button', { name: 'Hand to the team' }))
    expect(await within(screen.getByRole('form', { name: 'Give the agent team a requirement' })).findByRole('alert')).toHaveTextContent('A run is already going (409)')
    expect(apiCalls.filter((c) => c.method === 'POST' && c.path === RUNS).map((c) => c.body)).toEqual([{ requirement: 'A 90-second explainer film for the sales team' }])
    ok = true
    await user.click(screen.getByRole('button', { name: 'Hand to the team' }))
    await waitFor(() => expect(screen.queryByRole('form', { name: 'Give the agent team a requirement' })).toBeNull())
  })

  test('Stop asks first; only Confirm stop posts the stop', async () => {
    const user = userEvent.setup()
    setApiRoutes({ [BOARD]: () => runningBoard(), 'POST /api/apps/video-builder-team/runs/r1006a/stop': () => ({ ok: true }) })
    render(<TeamPage />)
    await screen.findAllByTestId('kt-lane')
    await user.click(screen.getByRole('button', { name: 'Stop' }))
    const dialog = screen.getByRole('alertdialog')
    expect(dialog).toHaveTextContent('Stop "Make an explainer film of about 60 seconds"?')
    expect(dialog).toHaveTextContent('The 2 running and queued agents will be stopped')
    expect(apiCalls.some((c) => c.method === 'POST')).toBe(false)
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(apiCalls.some((c) => c.method === 'POST')).toBe(false)
    await user.click(screen.getByRole('button', { name: 'Stop' }))
    await user.click(screen.getByRole('button', { name: 'Confirm stop' }))
    await waitFor(() => expect(apiCalls.filter((c) => c.method === 'POST').map((c) => c.path)).toEqual(['/api/apps/video-builder-team/runs/r1006a/stop']))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  })

  test('no runs: one plain line and the form, nothing else', async () => {
    setApiRoutes({ [BOARD]: () => emptyBoard() })
    render(<TeamPage />)
    const empty = await screen.findByTestId('kt-empty')
    expect(empty).toHaveTextContent('No runs yet. Write a requirement and hand it to the team.')
    expect(screen.queryAllByTestId('kt-lane')).toHaveLength(0)
    expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull()
    expect(screen.queryByRole('group', { name: 'Counters' })).toBeNull()
  })

  test('several runs: the picker asks the board for the chosen one', async () => {
    const user = userEvent.setup()
    setApiRoutes({ [BOARD]: (_b, path) => multiRunBoard(new URL(path, 'http://x').searchParams.get('run')) })
    render(<TeamPage pollMs={POLL} />)
    await screen.findAllByTestId('kt-lane')
    const picker = screen.getByRole('combobox', { name: 'Select run' })
    expect(within(picker).getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Make an explainer film of about 60 seconds · Fixing · Checks 6/12', 'A 90-second explainer film for the sales team · Done · Checks 12/12', 'Opening film for the product launch · Failed · Checks 6/12',
    ])
    await user.selectOptions(picker, 'r1005z')
    await waitFor(() => expect(screen.getByText('A 90-second explainer film for the sales team', { selector: '.kt-run-title' })).toBeInTheDocument())
    expect(apiCalls.some((c) => c.path === '/api/apps/video-builder-team/board?run=r1005z')).toBe(true)
    expect(screen.getByTestId('kt-tests-counter')).toHaveAccessibleName('Checks passed 12/12')
    expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull()
  })

  test('clicking a role looks at that role only: the feed filters, the rest dims; again shows all', async () => {
    const user = userEvent.setup()
    setApiRoutes({ [BOARD]: () => runningBoard() })
    const { container } = render(<TeamPage />)
    await screen.findAllByTestId('kt-lane')
    const feed = screen.getByTestId('kt-feed')
    expect(within(feed).getByText('Motion Designer started')).toBeInTheDocument()
    await user.click(within(laneOf('sound')).getByRole('button', { name: 'Show only Composer and Sound Designer' }))
    expect(within(feed).queryByText('Motion Designer started')).toBeNull()
    expect(within(feed).getByText('Composer and Sound Designer started')).toBeInTheDocument()
    expect(within(feed).getByText('MIX-2 failed, sent back to Composer and Sound Designer')).toBeInTheDocument()
    expect(laneOf('motion')).toHaveClass('is-dim')
    expect(container.querySelector('.kt-node[data-role="motion"]')).toHaveClass('is-dim')
    expect(container.querySelector('.kt-node[data-role="sound"]')).toHaveClass('is-focus')
    await user.click(within(laneOf('sound')).getByRole('button', { name: 'Stop showing only Composer and Sound Designer' }))
    expect(within(feed).getByText('Motion Designer started')).toBeInTheDocument()
  })

  test('Follow scrolls to the most active lane', async () => {
    const user = userEvent.setup()
    setApiRoutes({ [BOARD]: () => runningBoard() })
    render(<TeamPage />)
    await screen.findAllByTestId('kt-lane')
    expect(mostActive(runningBoard().run!)).toBe('motion')
    await user.click(screen.getByRole('button', { name: 'Follow' }))
    expect(laneOf('motion')).toHaveClass('is-followed')
    expect(laneOf('sound')).not.toHaveClass('is-followed')
    expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalled()
  })

  test('Esc takes the focus off a role', async () => {
    setApiRoutes({ [BOARD]: () => runningBoard() })
    const { container } = render(<TeamPage entry={{ run: 'r1006a', role: 'sound' }} />)
    await screen.findAllByTestId('kt-lane')
    expect(container.querySelector('.kt-node[data-role="sound"]')).toHaveClass('is-focus')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(container.querySelector('.kt-node[data-role="sound"]')).not.toHaveClass('is-focus')
  })

  test('a board without its route says so', async () => {
    render(<TeamPage />)
    expect(await screen.findByText(/The backend has no board endpoint yet/)).toBeInTheDocument()
  })
})
