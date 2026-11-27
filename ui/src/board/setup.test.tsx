import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { useAppApi } from '@kirocrew/app-sdk'
import { apiCalls, setApiRoutes } from '../test/stubs/app-sdk'
import { SetupPanel, type SetupStatus } from './Setup'

const BASE = '/api/apps/video-builder-team'
const status = (over: Partial<SetupStatus> = {}): SetupStatus => ({
  checks: [
    { id: 'node', label: 'Node 22 or newer', ok: true, required: true, detail: 'v22.1.0', fix: '' },
    { id: 'ffmpeg', label: 'ffmpeg', ok: false, required: true, detail: 'not found', fix: 'Install ffmpeg (macOS: brew install ffmpeg).' },
  ],
  workspace: { name: 'video-dlc', exists: false },
  members: { wanted: 2, missing: ['vdlc-director', 'vdlc-qa'] },
  knowledge: { name: 'Video Builder knowledge', exists: false },
  crew_error: '', narration: 'polly', ready: false, ...over,
})

function Harness({ onReady }: { onReady?: () => void }) {
  return <SetupPanel api={useAppApi()} onReady={onReady} />
}

test('shows what is missing, with a fix for each tool', async () => {
  setApiRoutes({ [`GET ${BASE}/setup/status`]: () => status() })
  render(<Harness />)
  expect(await screen.findByText(/Install ffmpeg/)).toBeInTheDocument()
  expect(screen.getByText(/Team members: 0 of 2/)).toBeInTheDocument()
  expect(screen.queryByText('Node 22 or newer')).toBeNull() // what passes is folded away
  await userEvent.click(screen.getByRole('button', { name: /Show all/ }))
  expect(screen.getByText('Node 22 or newer')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Add to Kiro Crew' })).toBeInTheDocument()
})

test('adds the missing Crew parts one call at a time, confirms the knowledge source, then reads the status again', async () => {
  const user = userEvent.setup()
  let done = false
  setApiRoutes({
    [`GET ${BASE}/setup/status`]: () => (done ? status({ ready: true }) : status()),
    [`GET ${BASE}/setup/plan`]: () => ({ steps: [
      { id: 'workspace', label: 'Create workspace video-dlc', method: 'POST', path: '/api/workspaces', body: { name: 'video-dlc' } },
      { id: 'member:vdlc-qa', label: 'Add member vdlc-qa', method: 'POST', path: '/api/agents', body: { name: 'vdlc-qa' } },
      { id: 'knowledge', label: 'Add knowledge source', method: 'POST', path: '/api/knowledge/sources', body: { name: 'K' },
        then: { method: 'POST', path: '/api/knowledge/sources/{id}/confirm', body: {} } },
    ] }),
    'POST /api/workspaces': () => ({}),
    'POST /api/agents': () => ({}),
    'POST /api/knowledge/sources': () => { done = true; return { source: { id: 's 1' } } },
    'POST /api/knowledge/sources/s%201/confirm': () => ({}),
  })
  const onReady = vi.fn()
  render(<Harness onReady={onReady} />)
  await user.click(await screen.findByRole('button', { name: 'Add to Kiro Crew' }))
  await waitFor(() => expect(onReady).toHaveBeenCalled())
  expect(apiCalls.filter((c) => c.method === 'POST').map((c) => c.path)).toEqual([
    '/api/workspaces', '/api/agents', '/api/knowledge/sources', '/api/knowledge/sources/s%201/confirm'])
  expect(screen.queryByTestId('kt-setup')).toBeNull() // ready: the panel is gone
})

test('a refused call is shown and nothing after it runs', async () => {
  const user = userEvent.setup()
  setApiRoutes({
    [`GET ${BASE}/setup/status`]: () => status(),
    [`GET ${BASE}/setup/plan`]: () => ({ steps: [
      { id: 'workspace', label: 'Create workspace video-dlc', method: 'POST', path: '/api/workspaces', body: {} },
      { id: 'member:vdlc-qa', label: 'Add member vdlc-qa', method: 'POST', path: '/api/agents', body: {} }] }),
    'POST /api/workspaces': () => { throw new Error('owner authorization required') },
  })
  render(<Harness />)
  await user.click(await screen.findByRole('button', { name: 'Add to Kiro Crew' }))
  expect(await screen.findByRole('alert')).toHaveTextContent(/owner authorization required/)
  expect(apiCalls.some((c) => c.path === '/api/agents')).toBe(false)
})

test('renders nothing once everything is ready', async () => {
  setApiRoutes({ [`GET ${BASE}/setup/status`]: () => status({ ready: true }) })
  const { container } = render(<Harness />)
  await waitFor(() => expect(apiCalls.length).toBeGreaterThan(0))
  expect(container.querySelector('[data-testid="kt-setup"]')).toBeNull()
})
