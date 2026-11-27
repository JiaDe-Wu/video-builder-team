import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import type { FileView, OutputAttempt, RoleOutput } from '../types'
import { apiCalls, setApiRoutes } from '../test/stubs/app-sdk'
import { clone, runningBoard } from '../test/fixtures'
import { TeamPage } from '../main'
import { lineKind, sortFiles, tabsFor } from './Outputs'

const API = '/api/apps/video-builder-team'
const BOARD = `GET ${API}/board*`

const attempt = (over: Partial<OutputAttempt> = {}): OutputAttempt => ({
  n: 1, kind: 'work', label: '', agent: 'f84496b48dc1536a', started: 1000, ended: 1041, credits: 2.6, error: null,
  summary: 'The audience is the sales team; afterwards they remember what evaluation is for', reply: 'DONE: The audience is the sales team; afterwards they remember what evaluation is for\n\n- Audience: 40 salespeople', task: '[video-builder-team run=r1006a role=audience]\n\nSay who the audience is and what they should remember',
  calls: [{ at: 1003, tool: 'Reading', kind: 'read', detail: 'README.md' }, { at: 1020, tool: 'Creating', kind: 'edit', detail: '1.1-audience-and-purpose.md' }],
  live: false, ...over,
})

const output = (role: string, over: Partial<RoleOutput> = {}): RoleOutput => ({
  run: 'r1006a', role, title: role, emoji: '', status: 'merged', branch: `team/r1006a/${role}`, folder: `/w/runs/r1006a/wt/${role}`, base: '5e1f0aa', head: 'd5d735a',
  writable: ['docs/1.1-audience-and-purpose.md'], ended: false, attempts: [attempt()],
  files: [
    { path: 'docs/notes.md', added: 3, removed: 0, status: 'A', output: false, owner: role },
    { path: 'docs/1.1-audience-and-purpose.md', added: 42, removed: 0, status: 'A', output: true, owner: role },
  ],
  ...over,
})

const fileView = (path: string, view: 'content' | 'diff'): FileView => ({
  path, view, lang: view === 'diff' ? 'diff' : path.endsWith('.md') ? 'markdown' : 'javascript', binary: false, size: 40, truncated: false,
  text: view === 'diff' ? `diff --git a/${path} b/${path}\n@@ -0,0 +1,2 @@\n+# Audience and purpose\n+Audience: 40 salespeople\n` : path.endsWith('.md') ? '# Audience and purpose\nAudience: 40 salespeople\n' : 'export const x = 1\nexport const y = 2\n',
})

function routes(extra: Record<string, (body: unknown, path: string) => unknown> = {}, board = runningBoard()) {
  setApiRoutes({
    [BOARD]: () => clone(board),
    [`GET ${API}/runs/r1006a/roles/prep`]: () => output('prep', { title: 'Prep' }),
    [`GET ${API}/runs/r1006a/roles/audience`]: () => output('audience', { title: 'Producer' }),
    [`GET ${API}/runs/r1006a/roles/route-misdirect`]: () => output('route-misdirect', { title: 'Route 1 (misdirection and reversal)', files: [] }),
    [`GET ${API}/runs/r1006a/roles/audience/file*`]: (_b, path) => {
      const q = new URLSearchParams(path.split('?')[1])
      return fileView(q.get('path')!, q.get('view') as 'content' | 'diff')
    },
    ...extra,
  })
}

const laneOf = (key: string) => screen.getAllByTestId('kt-lane').find((l) => l.dataset.role === key)!

describe('the outputs of each step', () => {
  test('a role card opens its deliverables: the promised file first, rendered; its diff on demand', async () => {
    const user = userEvent.setup()
    routes()
    render(<TeamPage pollMs={60_000} />)
    await screen.findAllByTestId('kt-lane')
    await user.click(within(laneOf('audience')).getByRole('button', { name: /View outputs/ }))
    const drawer = await screen.findByRole('dialog', { name: 'Producer outputs' })
    const list = await within(drawer).findByText('What it agreed to hand in')
    expect(list.nextElementSibling).toHaveTextContent('docs/1.1-audience-and-purpose.md')
    expect(await within(drawer).findByTestId('markdown')).toHaveTextContent('# Audience and purpose Audience: 40 salespeople')
    await user.click(within(drawer).getByRole('button', { name: 'Changes' }))
    await waitFor(() => expect(apiCalls.some((c) => c.path.endsWith(`/roles/audience/file?path=${encodeURIComponent('docs/1.1-audience-and-purpose.md')}&view=diff`))).toBe(true))
    const added = await within(drawer).findByText('+Audience: 40 salespeople')
    expect(added.closest('li')).toHaveClass('is-add')
    await user.click(within(drawer).getByRole('button', { name: /docs\/notes\.md/ }))
    expect(await within(drawer).findByTestId('kt-file-view')).toHaveTextContent('docs/notes.md')

    await user.click(within(drawer).getByRole('button', { name: /Route 1/ }))
    expect(await screen.findByRole('dialog', { name: 'Route 1 (misdirection and reversal) outputs' })).toBeInTheDocument()
    expect(await screen.findByText('It has not committed any files yet.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Previous step' }))
    expect(await screen.findByRole('dialog', { name: 'Producer outputs' })).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  test('its reply, its task and every tool call, per round', async () => {
    const user = userEvent.setup()
    routes({
      [`GET ${API}/runs/r1006a/roles/audience`]: () =>
        output('audience', {
          title: 'Producer',
          attempts: [attempt(), attempt({ n: 2, kind: 'fix', label: 'Fix MIX-2', reply: 'DONE: Changed MIX-2', calls: [{ at: 2001, tool: 'Running', kind: 'execute', detail: 'node --test checks/composer/' }], started: 2000, ended: 2030 })],
        }),
    })
    render(<TeamPage pollMs={60_000} />)
    await screen.findAllByTestId('kt-lane')
    await user.click(within(laneOf('audience')).getByRole('button', { name: /View outputs/ }))
    const drawer = await screen.findByRole('dialog', { name: 'Producer outputs' })
    await user.click(await within(drawer).findByRole('tab', { name: 'Its reply' }))
    expect(within(drawer).getByTestId('kt-reply')).toHaveTextContent('DONE: Changed MIX-2')  // the latest round first
    await user.click(within(drawer).getByRole('button', { name: 'Round 1 · Start' }))
    expect(within(drawer).getByTestId('kt-reply')).toHaveTextContent('Audience: 40 salespeople')
    await user.click(within(drawer).getByRole('tab', { name: 'Task it got' }))
    expect(within(drawer).getByText(/Say who the audience is and what they should remember/)).toBeInTheDocument()
    await user.click(within(drawer).getByRole('tab', { name: 'What it did' }))
    const calls = within(drawer).getByRole('list', { name: 'What it did' })
    expect(within(calls).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['0:03📖Reading README.md', '0:20✏️Creating 1.1-audience-and-purpose.md'])
  })

  test('a file on the card opens the drawer at that file', async () => {
    const user = userEvent.setup()
    routes()
    render(<TeamPage pollMs={60_000} />)
    await screen.findAllByTestId('kt-lane')
    await user.click(within(laneOf('audience')).getByRole('button', { name: 'docs/1.1-audience-and-purpose.md' }))
    const drawer = await screen.findByRole('dialog', { name: 'Producer outputs' })
    expect(await within(drawer).findByTestId('kt-file-view')).toHaveTextContent('docs/1.1-audience-and-purpose.md')
  })

  test('Whole product: its Film and stills to play first, then its files; there is no site to start', async () => {
    const user = userEvent.setup()
    routes({ [`GET ${API}/runs/r1006a/roles/run`]: () => output('run', { title: 'Whole product', attempts: [], files: [] }) })
    render(<TeamPage pollMs={60_000} />)
    await screen.findAllByTestId('kt-lane')
    expect(screen.queryByRole('button', { name: 'Open site' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Outputs' }))
    await screen.findByRole('dialog', { name: 'Prep outputs' })
    await user.click(screen.getByRole('button', { name: 'Whole product' }))
    const drawer = await screen.findByRole('dialog', { name: 'Whole product outputs' })
    expect(within(drawer).getAllByRole('tab').map((t) => t.textContent?.replace(/\d+$/, ''))).toEqual(['Film and stills', 'Output files'])
    expect(within(drawer).getByRole('tab', { name: 'Film and stills' })).toHaveAttribute('aria-selected', 'true')
    expect(within(drawer).getByTestId('kt-media')).toHaveTextContent('1 film · 9 still frames')
    await user.click(within(drawer).getByRole('tab', { name: /Output files/ }))
    expect(await within(drawer).findByText('No changes merged into the run branch yet.')).toBeInTheDocument()
    await act(async () => {})
  })
})

describe('helpers', () => {
  test('promised outputs come first; diff lines are classified', () => {
    expect(sortFiles(output('audience').files).map((f) => f.path)).toEqual(['docs/1.1-audience-and-purpose.md', 'docs/notes.md'])
    expect(['@@ -1 +1 @@', '+++ b/x', '+a', '-b', ' c'].map(lineKind)).toEqual(['is-hunk', 'is-meta', 'is-add', 'is-del', ''])
    expect(tabsFor('reviewer', false)).toEqual(['reply', 'task', 'calls'])
    expect(tabsFor('run', true)).toEqual(['media', 'files'])
  })
})

describe('the session runner', () => {
  test('Open session in Crew opens the role session in the dashboard (no message sent)', async () => {
    const { chatLaunches } = await import('../test/stubs/app-sdk')
    const board = runningBoard()
    board.run!.roles.find((l) => l.key === 'prep')!.session = 'video-builder-team-r1006a-1-ab12'
    routes({}, board)
    render(<TeamPage />)
    const user = userEvent.setup()
    await screen.findAllByTestId('kt-lane')
    await user.click(screen.getByRole('button', { name: 'Outputs' }))
    const drawer = await screen.findByTestId('kt-outputs')
    await user.click(await within(drawer).findByRole('button', { name: 'Open session in Crew' }))
    expect(chatLaunches).toEqual([{ slotKey: 'video-builder-team-r1006a-1-ab12', autoSend: false }])
  })
})
