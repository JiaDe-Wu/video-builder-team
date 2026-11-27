/** The video team's board: its phases (two gates in one), its experts, the counters of a task board, Checks for the checks,
 * the plain start form and empty board, and Film and stills. */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import VideoTeamApp, { TeamPage } from '../main'
import { parseEntry } from '../nav'
import { apiCalls, setApiRoutes } from '../test/stubs/app-sdk'
import { clone, emptyBoard, finishedBoard, replayRecord, runningBoard, videoBoard } from '../test/fixtures'
import type { Board } from '../types'
import { fmtStamp, paths } from './format'
import { layoutGraph } from './layout'
import { replayAt, replaySpan } from './timeline'

const API = '/api/apps/video-builder-team'
const BOARD = `GET ${API}/board*`
const serve = (b: Board) => setApiRoutes({ [BOARD]: () => clone(b) })
const titles = (c: HTMLElement) => [...c.querySelectorAll('.kt-phase-title')].map((t) => t.textContent ?? '')

describe('the app: one view, the team’s board', () => {
  test('the bar is the app’s name only: no tabs, no Projection; the board opens at once', async () => {
    serve(runningBoard())
    render(<VideoTeamApp pollMs={60_000} />)
    expect(await screen.findByTestId('kt-root')).toBeInTheDocument()
    const bar = screen.getByTestId('kt-appbar')
    expect(bar).toHaveTextContent('Video Builder team')
    expect(within(bar).queryAllByRole('tab')).toHaveLength(0)
    expect(screen.queryByRole('button', { name: 'Projection' })).toBeNull()
    expect(apiCalls.every((c) => !c.path.includes('/cto') && !c.path.endsWith('/site'))).toBe(true)
    const page = document.body.cloneNode(true) as HTMLElement
    page.querySelectorAll('style').forEach((x) => x.remove()) // the words shown, not the stylesheet
    for (const word of ['CTO', 'Delivery details', 'Issue', 'PR #', 'Open site', 'AI-DLC', 'Double 11', 'Taoyuan', 'Test']) expect(page.textContent).not.toContain(word)
  })

  test('the URL says the run and where (an old ?view=board link included); a picked run rewrites it', async () => {
    expect(parseEntry('?view=board&run=r1006a&phase=development')).toEqual({ run: 'r1006a', phase: 'development' })
    expect(parseEntry('?new=1')).toEqual({ new: true })
    window.history.replaceState(null, '', '/apps/video-builder-team?view=board&run=r1006a&gate=script-review')
    serve(runningBoard())
    render(<VideoTeamApp pollMs={60_000} />)
    expect(await screen.findByText('Script Reviewer', { selector: '.kt-focuschip, .kt-focuschip *' })).toBeInTheDocument()
  })
})

describe('phases: the team file’s (run.phases)', () => {
  test('the bands are its phases; Kickoff and script carries two gates, each with where it stands', async () => {
    serve(runningBoard())
    const { container } = render(<TeamPage pollMs={60_000} />)
    const graph = await screen.findByTestId('kt-graph')
    const t = titles(container)
    expect(t[0]).toBe('Orchestration') // the orchestrator's band: no number, the team numbers its own phases from 0
    expect(t.slice(1).map((x) => /^\d+ (?:Prep|Kickoff and script|Pre-production|Production|Delivery)/.exec(x)?.[0])).toEqual(['0 Prep', '1 Kickoff and script', '2 Pre-production', '3 Production', '4 Delivery'])
    const dev = t.find((x) => x.startsWith('1 Kickoff and script'))!
    expect(dev).toContain('✓ Kickoff')
    expect(dev).toContain('✓ Script lock')
    expect(t.find((x) => x.startsWith('4 Delivery'))).toContain('○ Sign-off') // not reached yet
    for (const word of ['Initialize', 'Ideation', 'Operations', 'Not executed this run']) expect(graph.textContent).not.toContain(word)
    expect(graph.textContent).toContain('Team · repo · dispatch')
    expect(graph).toHaveClass('is-wide') // 31 roles in 25 columns: the graph scrolls sideways instead of shrinking
  })

  test('a phase picked out by the URL (?phase=development) says its two gates; one the run does not have is dropped', async () => {
    serve(videoBoard('gate'))
    const { unmount } = render(<TeamPage pollMs={60_000} entry={{ run: 'r1006a', phase: 'development' }} />)
    const bar = await screen.findByTestId('kt-phasebar')
    expect(bar).toHaveTextContent('1 Kickoff and script · 11 roles · Gates Kickoff (Approved), Script lock (Waiting for approval)')
    expect(document.querySelector('.kt-node[data-role="arc"]')).toHaveClass('is-dim')
    unmount()
    serve(runningBoard())
    render(<TeamPage pollMs={60_000} entry={{ run: 'r1006a', phase: 'construction' }} />) // not a phase of this team
    await screen.findByTestId('kt-graph')
    await waitFor(() => expect(screen.queryByTestId('kt-phasebar')).toBeNull())
  })

  test('a phase the run does not need is a narrow grey band, before or after the ones it does', () => {
    const phases = runningBoard().run!.phases
    const roles = [
      { key: 'a', depends_on: [], phase: 'development' },
      { key: 'b', depends_on: ['a'], phase: 'production' },
    ]
    const lay = layoutGraph(roles, [['a', 'b']], { phases })
    expect(lay.phases.map((p) => `${p.key}${p.used ? '' : '·grey'}`)).toEqual(['init', 'prep·grey', 'development', 'preproduction·grey', 'production', 'delivery·grey'])
    for (const g of lay.phases.filter((p) => !p.used)) expect(g.x2 - g.x1).toBeLessThan(100)
    expect(lay.phases[lay.phases.length - 1].x2).toBeLessThanOrEqual(lay.width)
    expect(lay.phases.find((p) => p.key === 'development')!.gates).toEqual(['Kickoff', 'Script lock'])
  })
})

describe('experts: the team’s (run.experts)', () => {
  test('the strip and the list under the orchestrator name the team’s own members', async () => {
    serve(runningBoard())
    render(<TeamPage pollMs={60_000} />)
    const strip = await screen.findByTestId('kt-experts')
    expect(strip).toHaveTextContent("This team's 14 experts · 14 in use this run")
    const items = within(strip).getAllByRole('listitem')
    expect(items.map((li) => li.querySelector('b')?.textContent)).toContain('Director ×7')
    const motion = items.find((li) => li.querySelector('b')?.textContent?.startsWith('Motion Designer'))!
    expect(motion).toHaveAttribute('data-state', 'busy')
    expect(items.find((li) => li.querySelector('b')?.textContent === 'Final Reviewer')).toHaveAttribute('data-state', 'team')
    const roster = screen.getByTestId('kt-roster')
    expect(within(roster).getByText('14 experts · 31 roles this run')).toBeTruthy()
    expect(roster.querySelectorAll('.kt-roster-item')).toHaveLength(14)
  })

  test('a run that names no experts has no strip', async () => {
    const b = runningBoard()
    b.run!.experts = []
    serve(b)
    render(<TeamPage pollMs={60_000} />)
    await screen.findByTestId('kt-graph')
    expect(screen.queryByTestId('kt-experts')).toBeNull()
  })
})

describe('a task board, not a demo', () => {
  test('the counters are what running the work needs: Progress, Waiting on, Checks, Time', async () => {
    serve(runningBoard())
    render(<TeamPage pollMs={60_000} />)
    const kpis = await screen.findByRole('group', { name: 'Counters' })
    expect([...kpis.querySelectorAll('.kt-kpi-label')].map((l) => l.textContent)).toEqual(['Progress', 'Waiting on', 'Checks', 'Time'])
    for (const word of ['Parallel time saved', 'Compared with one agent', 'What this run used', 'Kiro Crew', 'Company standards', 'Gate record']) expect(kpis).not.toHaveTextContent(word)
    const r = runningBoard().run!
    const roles = r.roles.filter((l) => l.status !== 'skipped')
    const done = roles.filter((l) => l.status === 'done' || l.status === 'merged').length
    expect(screen.getByTestId('kt-progress')).toHaveAccessibleName(`Roles done ${done}/${roles.length}`)
    expect(screen.getByTestId('kt-progress-phase')).toHaveTextContent('Current phase 3 Production · 2 sitting this run out')
    expect(screen.getByTestId('kt-waiting')).toHaveTextContent('2 running')
    expect(kpis.querySelector('.kt-kpi-waiting')).toHaveTextContent('RunningMotion Designer, Composer and Sound Designer (round 2)')
    expect(screen.getByTestId('kt-tests-counter')).toHaveAccessibleName('Checks passed 6/12')
    expect(kpis).toHaveTextContent('Sent back by checks 1 time')
    expect(screen.getByTestId('kt-time')).toBeInTheDocument()
  })

  test('at a gate the counters say a person is waited for, and which gate; it opens that member', async () => {
    const user = userEvent.setup()
    serve(videoBoard('gate'))
    const { container } = render(<TeamPage pollMs={60_000} />)
    expect(await screen.findByTestId('kt-waiting')).toHaveTextContent('1 gate waiting for your approval')
    expect(screen.getByTestId('kt-progress-phase')).toHaveTextContent('Current phase 1 Kickoff and script')
    expect(screen.getByTestId('kt-tests-counter')).toHaveTextContent('Not run yet')
    await user.click(within(container.querySelector('.kt-kpi-waiting') as HTMLElement).getByRole('button', { name: 'Script lock' }))
    expect(container.querySelector('.kt-node[data-role="script-review"]')).toHaveClass('is-focus')
  })

  test('the checks are called Checks wherever they are shown', async () => {
    serve(runningBoard())
    render(<TeamPage pollMs={60_000} />)
    const wall = await screen.findByTestId('kt-wall')
    expect(within(wall).getByRole('heading', { level: 2 })).toHaveTextContent('Checks')
    expect(wall).toHaveTextContent('12 in all')
    expect(screen.getByTestId('kt-station')).toHaveAccessibleName('Checks 6/12')
    expect(screen.getByTestId('kt-graph')).toHaveTextContent('Checks all green')
    expect(screen.getByTestId('kt-graph')).not.toHaveTextContent('Test')
    expect(screen.getByRole('group', { name: 'Counters' })).not.toHaveTextContent('Test')
  })

  test('no task yet: one plain line and the form; a placeholder only, no examples, no team to pick; it goes out with the requirement only', async () => {
    const user = userEvent.setup()
    setApiRoutes({ [BOARD]: () => emptyBoard(), [`POST ${API}/runs`]: () => ({ run: 'r1101abcd' }) })
    render(<VideoTeamApp pollMs={60_000} />)
    const empty = await screen.findByTestId('kt-empty')
    expect(empty).toHaveTextContent('No runs yet. Write a requirement and hand it to the team.')
    expect(within(empty).queryByRole('heading')).toBeNull()
    expect(within(empty).queryByRole('group', { name: 'Requirement examples' })).toBeNull()
    expect(within(empty).queryByRole('combobox')).toBeNull()
    expect(within(empty).queryByText('Advanced options')).toBeNull()
    const box = within(empty).getByLabelText('Requirement for the agent team')
    expect(box).toHaveValue('')
    expect(box.getAttribute('placeholder')).toContain('private material')
    expect(box.getAttribute('placeholder')).toContain('It must make clear')
    expect(within(empty).getByRole('button', { name: 'Hand to the team' })).toBeDisabled() // nothing to hand over yet
    await user.type(box, 'Opening film for the Day 1 9:00 session, about 60 seconds')
    await user.click(within(empty).getByRole('button', { name: 'Hand to the team' }))
    await waitFor(() => expect(apiCalls.find((c) => c.method === 'POST' && c.path === `${API}/runs`)?.body).toEqual({ requirement: 'Opening film for the Day 1 9:00 session, about 60 seconds' }))
  })

  test('New requirement on a running board: the same plain form', async () => {
    const user = userEvent.setup()
    serve(runningBoard())
    render(<TeamPage pollMs={60_000} />)
    await user.click(await screen.findByRole('button', { name: 'New requirement' }))
    const form = screen.getByRole('form', { name: 'Give the agent team a requirement' })
    expect(within(form).queryByRole('group', { name: 'Requirement examples' })).toBeNull()
    expect(within(form).queryByText('Advanced options')).toBeNull()
    expect(within(form).getByLabelText('Requirement for the agent team')).toHaveValue('')
  })

  test('at Script lock (a read-only review’s gate): the next phase starts once it is approved; Send back names a member it reads', async () => {
    const user = userEvent.setup()
    setApiRoutes({ [BOARD]: () => videoBoard('gate'), [`POST ${API}/runs/*`]: () => ({ ok: true }) })
    render(<TeamPage pollMs={60_000} />)
    const gate = await screen.findByTestId('kt-gate')
    expect(within(gate).getAllByRole('button').map((b) => b.textContent)).toEqual(['✓ Approve', 'Discuss', 'Send back'])
    await user.click(within(gate).getByRole('button', { name: 'Approve Script lock' }))
    let dialog = await screen.findByTestId('kt-gate-dialog')
    expect(dialog).toHaveTextContent('After approval, the later roles start. Your comment is recorded on the sign-off sheet.')
    expect(dialog).toHaveTextContent('Ready to ship: all 6 units advance the core')
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await user.click(within(screen.getByTestId('kt-gate')).getByRole('button', { name: 'Send back' }))
    dialog = await screen.findByTestId('kt-gate-dialog')
    expect(dialog).toHaveTextContent('"Send back: Producer"')
    await user.type(within(dialog).getByLabelText('Comment'), 'Send back: Screenwriter. Replace the numbers in unit 4 with sourced ones')
    await user.click(within(dialog).getByRole('button', { name: 'Confirm send back' }))
    await waitFor(() => expect(apiCalls.find((c) => c.method === 'POST')?.body).toEqual({ role: 'script-review', decision: 'revise', note: 'Send back: Screenwriter. Replace the numbers in unit 4 with sourced ones' }))
  })
})

describe('Film and stills', () => {
  test('the newest video plays first; the list picks another; the stills open large and step through', async () => {
    const user = userEvent.setup()
    const b = finishedBoard(false)
    serve(b)
    render(<TeamPage pollMs={60_000} />)
    const panel = await screen.findByTestId('kt-media')
    expect(panel).toHaveTextContent('4 films · 9 still frames')
    const player = within(panel).getByTestId('kt-media-player') as HTMLVideoElement
    const final = b.run!.media.find((m) => m.path === 'renders/final-16x9.mp4')!
    expect(player.getAttribute('src')).toBe(paths.media('r1006a', final.path, final.mtime))
    expect(player.getAttribute('src')).toBe(`${API}/runs/r1006a/media?path=renders%2Ffinal-16x9.mp4&v=${Math.round(final.mtime)}`)
    expect(player).toHaveAttribute('controls')
    expect(within(panel).getByText('Final film landscape 16:9', { selector: 'figcaption b' })).toBeTruthy()
    expect(panel).toHaveTextContent(fmtStamp(final.mtime))
    await user.click(within(panel).getByRole('button', { name: /Animatic \(2\.7\)/ }))
    expect(within(panel).getByTestId('kt-media-player').getAttribute('src')).toContain('path=renders%2Fanimatic.mp4')
    const stills = within(panel).getByRole('list', { name: 'Still frames' })
    expect(within(stills).getAllByRole('button')).toHaveLength(9)
    await user.click(within(stills).getByRole('button', { name: 'View large: Contact sheet' }))
    const box = screen.getByTestId('kt-lightbox')
    expect(box).toHaveAccessibleName('Still frame: Contact sheet')
    expect(within(box).getByRole('img', { name: 'Contact sheet' }).getAttribute('src')).toContain('path=build%2Fsheet%2Fcontact.jpg')
    await user.click(within(box).getByRole('button', { name: 'Next still' }))
    expect(screen.getByTestId('kt-lightbox')).toHaveAccessibleName('Still frame: Shot 1 key frame')
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(screen.getByTestId('kt-lightbox')).toHaveAccessibleName('Still frame: Contact sheet')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByTestId('kt-lightbox')).toBeNull()
  })

  test('a video that cannot be read says so; the top bar goes to the panel', async () => {
    const user = userEvent.setup()
    serve(runningBoard())
    render(<TeamPage pollMs={60_000} />)
    const panel = await screen.findByTestId('kt-media')
    fireEvent.error(within(panel).getByTestId('kt-media-player'))
    expect(within(panel).getByRole('status')).toHaveTextContent('Cannot play "Animatic (2.7)"')
    const scroll = HTMLElement.prototype.scrollIntoView as unknown as { mock: { contexts: unknown[] } }
    await user.click(screen.getByRole('button', { name: /^Film and stills/ }))
    expect(scroll.mock.contexts).toContain(panel)
  })

  test('nothing rendered yet: No final film or still frames yet', async () => {
    serve(videoBoard('none'))
    render(<TeamPage pollMs={60_000} />)
    expect(await screen.findByTestId('kt-media-empty')).toHaveTextContent('No final film or still frames yet')
    expect(screen.queryByTestId('kt-media-player')).toBeNull()
  })

  test('a replay shows the files there were by then', () => {
    const { run, events } = replayRecord()
    const span = replaySpan(run, events)
    const animatic = run.media.find((m) => m.path === 'renders/animatic.mp4')!.mtime
    const then = replayAt(run, events, Math.max(span.start, animatic + 1))
    expect(then.media.map((m) => m.path)).toContain('renders/animatic.mp4')
    expect(then.media.map((m) => m.path)).not.toContain('renders/draft-v1.mp4')
  })
})
