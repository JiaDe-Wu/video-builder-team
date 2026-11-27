import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { apiCalls, apiError, setApiRoutes } from '../test/stubs/app-sdk'
import { runningBoard } from '../test/fixtures'
import { TeamPage } from '../main'

const API = '/api/apps/video-builder-team'

describe('open folder', () => {
  test('the top bar shows where the project is and opens it in Finder or Kiro', async () => {
    const user = userEvent.setup()
    setApiRoutes({
      [`GET ${API}/board*`]: () => runningBoard(),
      [`POST ${API}/runs/r1006a/open`]: (body) => {
        if ((body as { app: string }).app === 'kiro') throw apiError(502, 'open_failed', 'Cannot open: Kiro is not installed')
        return { ok: true, path: '/x', app: 'finder' }
      },
    })
    render(<TeamPage pollMs={60_000} />)
    await screen.findAllByTestId('kt-lane')
    await user.click(screen.getByRole('button', { name: '📁 Folder' }))
    const panel = screen.getByRole('region', { name: 'Project folder' })
    expect(within(panel).getByText('~/workplace/video-builder-team/runs/r1006a/wt/_run')).toBeInTheDocument()
    await user.click(within(panel).getByRole('button', { name: '📁 Open in Finder' }))
    expect(await within(panel).findByRole('status')).toHaveTextContent('Opened in Finder')
    await user.click(within(panel).getByRole('button', { name: 'Open in Kiro' }))
    expect(await within(panel).findByText(/^Cannot open: Kiro is not installed/)).toBeInTheDocument()
    expect(apiCalls.filter((c) => c.method === 'POST').map((c) => c.body)).toEqual([{ role: null, app: 'finder' }, { role: null, app: 'kiro' }])
    await user.click(within(panel).getByRole('button', { name: 'Close project folder' }))
    expect(screen.queryByRole('region', { name: 'Project folder' })).toBeNull()
  })

  test('the Pictures panel opens the finished film: its folder in Finder, or the player', async () => {
    const user = userEvent.setup()
    const board = runningBoard() as any
    board.run.media = [{ path: 'renders/film.mp4', kind: 'video', bytes: 1000, mtime: 1_800_000_000, label: 'film.mp4', stage: 'cut', role: null }]
    setApiRoutes({ [`GET ${API}/board*`]: () => board, [`POST ${API}/runs/r1006a/open`]: () => ({ ok: true, path: '/x/film.mp4', app: 'film-reveal' }) })
    render(<TeamPage pollMs={60_000} />)
    await screen.findAllByTestId('kt-lane')
    const strip = await screen.findByTestId('kt-previews')
    await user.click(within(strip).getByRole('button', { name: /Open film folder/ }))
    expect(await within(strip).findByRole('status')).toHaveTextContent('Selected the film in Finder')
    await user.click(within(strip).getByRole('button', { name: /Open in player/ }))
    expect(apiCalls.filter((c) => c.path === `${API}/runs/r1006a/open`).map((c) => (c.body as { app: string }).app)).toEqual(['film-reveal', 'film-play'])
  })
})
