/** Branches: tick two directions at Kickoff and the run splits into two branches; the run picker puts a parent run and its branches together; the branch cards, the parent run's banner; and in the
 * side-by-side window: approve Greenlight, stop one, see the delivery. */
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import type { Board, GateResult } from '../types'
import { apiCalls, setApiRoutes, useAppApi } from '../test/stubs/app-sdk'
import { BRANCH_A, BRANCH_B, PARENT, branchList, branchedBoard, clone, g0Board, lane } from '../test/fixtures'
import { TeamPage } from '../main'
import { BranchCompare, branchCut, branchSheets } from './Branches'
import { groupRuns } from './Header'
import { paths } from './format'

const API = '/api/apps/video-builder-team'
const boardOf = (path: string): Board => {
  const run = new URLSearchParams(path.split('?')[1] ?? '').get('run')
  return clone(run === BRANCH_B ? branchedBoard('b') : run === PARENT ? branchedBoard('parent') : branchedBoard('a'))
}
const posts = () => apiCalls.filter((c) => c.method === 'POST')

describe('tick two directions at Kickoff: the run splits into two branches', () => {
  test('the answers go as a list; the board says which branches it split into and goes to the first one', async () => {
    const user = userEvent.setup()
    let split = false
    setApiRoutes({
      [`GET ${API}/board*`]: (_b, path) => (split ? boardOf(path) : clone(g0Board())),
      [`POST ${API}/runs/*`]: (): GateResult => {
        split = true
        return { ok: true, run: 'r1006a', role: 'g0-pack', decision: 'approve', status: 'branched', branches: [{ id: BRANCH_A, label: 'A Referee seat', option: 'A' }, { id: BRANCH_B, label: 'B Fable', option: 'B' }] }
      },
      [`GET ${API}/runs/*`]: () => branchList(),
    })
    render(<TeamPage pollMs={60_000} />)
    const gate = await screen.findByTestId('kt-gate')
    await user.click(within(gate).getByRole('button', { name: 'Approve Kickoff' }))
    const dialog = await screen.findByTestId('kt-gate-dialog')
    await user.click(within(dialog).getByRole('checkbox', { name: /A\. Misdirection and reversal/ }))
    await user.click(within(dialog).getByRole('button', { name: /^Confirm approval/ }))
    await waitFor(() => expect(posts()[0]?.body).toEqual({ role: 'g0-pack', decision: 'approve', note: '', answers: { 1: ['A', 'B'] } }))
    const said = await screen.findByTestId('kt-split')
    expect(said).toHaveTextContent('Split at "Kickoff" into 2 branches: Branch A Referee seat, Branch B Fable. You are looking at Branch A Referee seat')
    await waitFor(() => expect(apiCalls.some((c) => c.method === 'GET' && c.path === paths.board(BRANCH_A))).toBe(true))
    expect(await screen.findByTestId('kt-branches')).toBeInTheDocument()
    expect(screen.getByTestId('kt-run-status')).toHaveTextContent('Running')
  })
})

describe('run picker and branch cards', () => {
  test('the picker puts a parent first (Branched) and its branches indented under it', async () => {
    const b = branchedBoard('a')
    expect(groupRuns(b.runs).map((x) => [x.card.id, x.branch])).toEqual([[PARENT, false], [BRANCH_A, true], [BRANCH_B, true]])
    setApiRoutes({ [`GET ${API}/board*`]: (_b, path) => boardOf(path), [`GET ${API}/runs/*`]: () => branchList() })
    render(<TeamPage pollMs={60_000} />)
    const picker = await screen.findByRole('combobox', { name: 'Select run' })
    const options = within(picker).getAllByRole('option').map((o) => o.textContent ?? '')
    expect(options[0]).toMatch(/^Make an explainer film of about 60 seconds · Branched · /)
    expect(options[1]).toMatch(/^\u00a0\u00a0└ Branch A Referee seat · Running · /)
    expect(options[2]).toMatch(/^\u00a0\u00a0└ Branch B Fable · /)
    expect((picker as HTMLSelectElement).value).toBe(BRANCH_A)
  })

  test('a branch shows one card per branch: where it is, its gate, its newest picture, credits and time; a card opens that branch', async () => {
    const user = userEvent.setup()
    setApiRoutes({ [`GET ${API}/board*`]: (_b, path) => boardOf(path), [`GET ${API}/runs/*`]: () => branchList() })
    render(<TeamPage pollMs={60_000} />)
    const card = await screen.findByTestId('kt-branches')
    expect(card).toHaveTextContent('This is Branch A Referee seat (option A) split from "Make an explainer film of about 60 seconds"')
    const [a, b] = await within(card).findAllByTestId('kt-branch')
    expect(a).toHaveAccessibleName('Branch A Referee seat: Awaiting your approval: Greenlight (viewing)')
    expect(b).toHaveAccessibleName('Branch B Fable: Done, Signed off: Alex Reviewer')
    expect(a).toHaveTextContent('Time 30:30 · 41.2 credits · latest picture: Still frames')
    expect(a.querySelector('img')!.getAttribute('src')).toBe(paths.media(BRANCH_A, 'docs/sheets/2.7-cuts.jpg', branchList().branches[0].media[2].mtime))
    expect(b).toHaveTextContent('Signed off: Alex Reviewer')
    expect(b.querySelector('img')!.getAttribute('src')).toContain(`/runs/${BRANCH_B}/poster?path=renders%2Fb-delivery.mp4`)
    // the inherited lanes are the parent's: dimmed, tagged
    const lanes = screen.getAllByTestId('kt-lane')
    const g0 = lanes.find((l) => l.dataset.role === 'g0-pack')!
    expect(g0).toHaveClass('is-inherited')
    expect(within(g0).getByText('Inherited')).toBeInTheDocument()
    expect(lanes.find((l) => l.dataset.role === 'script')).not.toHaveClass('is-inherited')
    await user.click(b)
    await waitFor(() => expect(apiCalls.some((c) => c.path === paths.board(BRANCH_B))).toBe(true))
  })

  test('the parent that split says its own lanes stopped at the gate, and points to its branches', async () => {
    const user = userEvent.setup()
    // what was at work when it split is stopped there (failed: it is redone in each branch): nothing to retry on the parent
    const parent = branchedBoard('parent')
    const s = lane(parent, 'script')
    Object.assign(s, { status: 'failed', agent: s.agent && { ...s.agent, error: 'The run split into branches; this step is redone in each branch' } })
    setApiRoutes({ [`GET ${API}/board*`]: (_b, path) => (path.includes('run=') ? boardOf(path) : clone(parent)), [`GET ${API}/runs/*`]: () => branchList() })
    render(<TeamPage pollMs={60_000} />)
    const banner = await screen.findByTestId('kt-branched')
    expect(screen.queryByRole('button', { name: /Retry/ })).toBeNull()
    expect(screen.queryByTestId('kt-sign')).toBeNull()
    expect(banner).toHaveTextContent('This run split into 2 branches at the "Kickoff" gate; its own lanes stop at that gate, the later work is done in the branches, and each branch is signed off on its own.')
    expect(screen.getByTestId('kt-run-status')).toHaveTextContent('Branched')
    expect(await screen.findAllByTestId('kt-branch')).toHaveLength(2)
    await user.click(within(banner).getByRole('button', { name: 'Branch B Fable ›' }))
    await waitFor(() => expect(apiCalls.some((c) => c.path === paths.board(BRANCH_B))).toBe(true))
  })
})

describe('side-by-side comparison', () => {
  test('what each column shows: its newest Animatic or Final film with its poster, its 2.7 / 3.7 sheets, its gate', () => {
    const [a, b] = branchList().branches
    expect(branchCut(a)!.path).toBe('renders/a-draft.mp4')
    expect(branchCut(b)!.path).toBe('renders/b-delivery.mp4') // the film, not the newer-named draft
    expect(branchSheets(b).map((g) => [g.title, g.items.length])).toEqual([['2.7 Animatic contact sheet', 1], ['3.7 Review contact sheet', 2]])
  })

  test('Approve Greenlight and Stop this one ask first, then call the branch’s own gate and stop; the Delivery lists the delivered branch', async () => {
    const user = userEvent.setup()
    setApiRoutes({ [`GET ${API}/runs/*`]: () => branchList(), [`POST ${API}/runs/*`]: () => ({ ok: true }) })
    render(<BranchCompare api={useAppApi()} rid={BRANCH_A} onClose={() => {}} />)
    const cols = await screen.findAllByTestId('kt-compare-col')
    expect(cols).toHaveLength(2)
    const [a, b] = cols
    const video = within(a).getByTestId('kt-compare-video')
    expect(video.getAttribute('src')).toContain(`/runs/${BRANCH_A}/media?path=renders%2Fa-draft.mp4`)
    expect(video.getAttribute('poster')).toContain(`/runs/${BRANCH_A}/poster?path=renders%2Fa-draft.mp4`)
    expect(within(a).getByTestId('kt-compare-gate')).toHaveTextContent('Awaiting your approval: Greenlight')
    expect(within(b).queryByRole('button', { name: 'Approve Greenlight, continue' })).toBeNull()
    expect(within(b).queryByRole('button', { name: 'Stop this one' })).toBeNull() // done: nothing to stop
    // a contact sheet opens large
    await user.click(within(a).getByRole('button', { name: 'View large: Branch A Referee seat 2.7-cuts.jpg' }))
    expect(screen.getByTestId('kt-viewer')).toHaveTextContent('1/2') // sheets in path order: cuts, marks
    await user.click(within(screen.getByTestId('kt-viewer')).getByRole('button', { name: 'Close' }))

    await user.click(within(a).getByRole('button', { name: 'Approve Greenlight, continue' }))
    expect(posts()).toHaveLength(0) // a confirmation first
    const ask = within(a).getByRole('alertdialog', { name: 'Approve Branch A Referee seat' })
    await user.click(within(ask).getByRole('button', { name: /^Confirm approval/ }))
    await waitFor(() => expect(posts().map((c) => [c.path, c.body])).toEqual([[paths.gate(BRANCH_A), { role: 'animatic', decision: 'approve', note: '' }]]))
    expect(await within(a).findByText('Branch A Referee seat approved Greenlight and carries on')).toBeInTheDocument()

    await user.click(within(a).getByRole('button', { name: 'Stop this one' }))
    await user.click(within(within(a).getByRole('alertdialog', { name: 'Stop Branch A Referee seat' })).getByRole('button', { name: 'Cancel' }))
    expect(posts()).toHaveLength(1)
    await user.click(within(a).getByRole('button', { name: 'Stop this one' }))
    await user.click(within(a).getByRole('button', { name: 'Confirm stop' }))
    await waitFor(() => expect(posts()[1]).toMatchObject({ path: paths.stop(BRANCH_A), body: {} }))

    const deliver = screen.getByTestId('kt-compare-delivery')
    expect(within(deliver).getAllByRole('listitem').map((li) => li.textContent)).toEqual([expect.stringContaining('Branch B FableAlex Reviewer signed offrenders/b-delivery.mp4')])
    await user.click(within(deliver).getByRole('button', { name: 'Play Branch B Fable final film' }))
    const v = screen.getByTestId('kt-viewer-video')
    expect(v.getAttribute('src')).toContain(`/runs/${BRANCH_B}/media?path=renders%2Fb-delivery.mp4`)
  })

  test('opened from the Branches card on the board', async () => {
    const user = userEvent.setup()
    setApiRoutes({ [`GET ${API}/board*`]: (_b, path) => boardOf(path), [`GET ${API}/runs/*`]: () => branchList() })
    render(<TeamPage pollMs={60_000} />)
    const card = await screen.findByTestId('kt-branches')
    await user.click(await within(card).findByRole('button', { name: 'Compare side by side' }))
    const win = await screen.findByTestId('kt-compare')
    expect(await within(win).findAllByTestId('kt-compare-col')).toHaveLength(2)
    expect(apiCalls.some((c) => c.path === paths.branches(BRANCH_A))).toBe(true)
    await user.click(within(win).getByRole('button', { name: 'Close branch comparison' }))
    expect(screen.queryByTestId('kt-compare')).toBeNull()
  })
})
