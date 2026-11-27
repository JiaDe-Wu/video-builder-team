/** The board's cards around the run: the knowledge source, the sign-off sheet, who sits the run out, the hover card of a member,
 * an imported run. */
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import type { Board } from '../types'
import { apiCalls, setApiRoutes } from '../test/stubs/app-sdk'
import { clone, failedBoard, finishedBoard, runningBoard } from '../test/fixtures'
import { TeamPage } from '../main'
import { StartForm } from './Header'

const API = '/api/apps/video-builder-team'
const serve = (b: Board) => setApiRoutes({ [`GET ${API}/board*`]: () => clone(b) })

describe('knowledge base and sign-off sheet', () => {
  test('the board shows the team’s knowledge source and what the roles looked up', async () => {
    serve(runningBoard())
    render(<TeamPage pollMs={60_000} />)
    const kb = await screen.findByTestId('kt-kb')
    expect(kb).toHaveTextContent('Knowledge base "Video Builder knowledge base"')
    expect(within(kb).getByText(/142 documents · synced/)).toBeTruthy()
    expect(within(kb).getByText('Looked up "AgentCore evaluation metric definitions"')).toBeTruthy()
    expect(within(kb).getByText('Read data knowledge/forms/analogy-and-fable.md')).toBeTruthy()
    expect(screen.queryByTestId('kt-sign')).toBeNull() // still running: nothing to sign yet
  })

  test('a finished run gets a sign-off card; the person signs the film off', async () => {
    const user = userEvent.setup()
    let signed = false
    setApiRoutes({
      [`GET ${API}/board*`]: () => clone(finishedBoard(signed)),
      [`POST ${API}/runs/r1006a/signoff`]: () => {
        signed = true
        return { ok: true }
      },
    })
    render(<TeamPage pollMs={60_000} />)
    const card = await screen.findByTestId('kt-sign')
    expect(card).toHaveTextContent('12/12 passed')
    for (const word of ['Issue', 'PR', 'CTO', 'Deploy', 'Risks caught']) expect(card).not.toHaveTextContent(word)
    await user.type(within(card).getByLabelText('Signed by'), 'Alex Reviewer')
    await user.click(within(card).getByRole('button', { name: 'Sign off' }))
    expect(apiCalls.filter((c) => c.method === 'POST' && c.path.endsWith('/signoff')).map((c) => c.body)).toEqual([{ by: 'Alex Reviewer', note: '' }])
    expect(await within(await screen.findByTestId('kt-sign')).findByText(/signed off on/)).toBeTruthy()
  })

  test('the decisions people made at the four gates are on the card in the order they were made, and every review', async () => {
    serve(finishedBoard(false))
    render(<TeamPage pollMs={60_000} />)
    const card = await screen.findByTestId('kt-sign')
    const decided = within(card).getByText('Decisions made by people').nextElementSibling as HTMLElement
    expect(within(decided).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Approved Kickoff: Pick Route 2 (analogy and fable), landscape 16:9', 'Approved Script lock: Approved. Replace the numbers in unit 4 with sourced ones', 'Approved Greenlight: Greenlight approved', 'Approved Sign-off: OK to release',
    ])
    const reviews = within(card).getByTestId('kt-sign-reviews')
    expect(within(reviews).getAllByRole('listitem').map((li) => li.textContent?.split(': ')[0])).toEqual(['Script Reviewer', "Director's film review", 'Final Reviewer', 'Screening'])
  })

  test('an overruled review is one of the decisions people made, on the card', async () => {
    const b = finishedBoard(false)
    b.run!.overruled = { role: 'script-review', note: 'I accept the risk; unit 4 gets checked in the next version', review: 'Needs changes: the numbers in unit 4 have no sources' }
    serve(b)
    render(<TeamPage pollMs={60_000} />)
    expect(within(await screen.findByTestId('kt-sign')).getByTestId('kt-sign-overruled')).toHaveTextContent('Overruled the review and approved Script lock: I accept the risk; unit 4 gets checked in the next version')
  })

  test('a run that failed gets a card that says why it cannot be signed', async () => {
    serve(failedBoard())
    render(<TeamPage pollMs={60_000} />)
    const card = await screen.findByTestId('kt-sign')
    expect(within(card).getByTestId('kt-sign-blocked')).toHaveTextContent('The run failed, so it cannot be signed off')
    expect(within(card).queryByLabelText('Signed by')).toBeNull()
  })
})

describe('who sits this run out, and what a member did', () => {
  test('a member sitting the run out has no node or lane of its own, and the board says why', async () => {
    serve(runningBoard())
    const { container } = render(<TeamPage pollMs={60_000} />)
    expect(await screen.findByTestId('kt-lanes-out')).toHaveTextContent('Sitting this run out: Beat timing (This film uses read-through timing), Reading timing (This film uses read-through timing)')
    expect(container.querySelector('.kt-nodes [data-role="beats"]')).toBeNull()
    expect(container.querySelector('.kt-nodes [data-role="motion"]')).not.toBeNull()
  })

  test('resting the pointer on a member shows what it did, with View outputs and its session', async () => {
    const user = userEvent.setup()
    serve(runningBoard())
    const { container } = render(<TeamPage pollMs={60_000} />)
    await screen.findByTestId('kt-orch')
    await user.hover(container.querySelector('.kt-node[data-role="motion"]')!)
    const card = await screen.findByTestId('kt-ncard', {}, { timeout: 2000 })
    expect(within(card).getByRole('button', { name: 'View outputs' })).toBeTruthy()
    expect(within(card).getByRole('button', { name: 'Open session in Crew' })).toBeTruthy()
    expect(within(card).getByText(/Checks it owns: 0\/4 passed/)).toBeTruthy()
  })

  test('the open form asks again who the team would be, so a member just added in Crew shows up without retyping', async () => {
    const preview = vi.fn(() => Promise.reject(new Error('not needed here')))
    render(<StartForm onStart={async () => {}} preview={preview} refreshMs={400} />)
    await waitFor(() => expect(preview.mock.calls.length).toBeGreaterThanOrEqual(3), { timeout: 3000 })
    expect(new Set(preview.mock.calls.map((c) => (c as unknown[])[0]))).toEqual(new Set(['']))
  })

  test('a run imported from another Mac says so and offers nothing that needs its files', async () => {
    const b = runningBoard()
    b.run!.status = 'failed'
    b.runs[0].status = 'failed'
    b.run!.imported = { from: "Alex Reviewer's Mac" }
    b.run!.roles.find((l) => l.key === 'motion')!.status = 'failed'
    serve(b)
    render(<TeamPage pollMs={60_000} />)
    expect(await screen.findByText("Imported · Alex Reviewer's Mac")).toBeTruthy()
    expect(screen.queryByRole('button', { name: '📁 Folder' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Retry \d+ failed/ })).toBeNull()
    expect(screen.getByRole('button', { name: '▶ Replay' })).toBeTruthy()
  })
})
