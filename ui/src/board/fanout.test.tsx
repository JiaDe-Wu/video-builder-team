/** Fan-out and tool nodes: a template is split into several paths by the list upstream wrote, and the paths sit under its group header ("Route ×3"); a tool node is tagged "Tool", and in its outputs
 * the "Run log" is the last few dozen lines of the command output, shown monospaced like a terminal. */
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import type { RoleOutput } from '../types'
import { setApiRoutes } from '../test/stubs/app-sdk'
import { clone, fanoutBoard, lane, runningBoard } from '../test/fixtures'
import { TeamPage } from '../main'
import { laneItems } from './Lanes'
import { isToolLane, templateTitle } from './format'
import { logText } from './Outputs'

const API = '/api/apps/video-builder-team'

describe('fan-out', () => {
  test('an expanded template is a group of its instances, in their order; the rest stay one lane each, in team order', () => {
    const items = laneItems(fanoutBoard().run!.roles)
    const g = items.find((x) => x.kind === 'group')
    expect(g && g.kind === 'group' && [g.template.key, g.instances.map((l) => l.key)]).toEqual(['route', ['route-misdirect', 'route-analogy', 'route-presence']])
    expect(items.slice(0, 3).map((x) => (x.kind === 'lane' ? x.lane.key : `[${x.template.key}]`))).toEqual(['prep', 'audience', '[route]'])
    expect(items.filter((x) => x.kind === 'lane').some((x) => x.kind === 'lane' && x.lane.template)).toBe(false)
    // no template, no group: the snapshot as it was
    expect(laneItems(runningBoard().run!.roles).every((x) => x.kind === 'lane')).toBe(true)
    // a template not expanded yet (still waiting for its list) is a lane like any other
    const b = fanoutBoard()
    lane(b, 'route').status = 'waiting'
    expect(laneItems(b.run!.roles).some((x) => x.kind === 'group')).toBe(false)
    expect(templateTitle('Rough {item}')).toBe('Rough')
    expect(templateTitle('Route ({item.name})')).toBe('Route')
  })

  test('on the board: the group header says Route ×3 and holds its three lanes; a tool node is tagged Tool and shows no model', async () => {
    setApiRoutes({ [`GET ${API}/board*`]: () => clone(fanoutBoard()) })
    render(<TeamPage pollMs={60_000} />)
    const group = await screen.findByTestId('kt-lane-group')
    expect(group).toHaveAccessibleName('Route ×3')
    expect(within(group).getByText('Route ×3')).toBeInTheDocument()
    expect(group).toHaveTextContent('Split into 3 paths by docs/1.2-angles.json · 3/3 done')
    expect(within(group).getAllByTestId('kt-lane').map((l) => l.dataset.role)).toEqual(['route-misdirect', 'route-analogy', 'route-presence'])
    expect(screen.getAllByTestId('kt-lane').some((l) => l.dataset.role === 'route')).toBe(false) // the header stands for it
    const prep = screen.getAllByTestId('kt-lane').find((l) => l.dataset.role === 'prep')!
    expect(within(prep).getByText('Tool')).toBeInTheDocument()
    expect(prep.querySelector('.kt-lane-model')).toBeNull()
    expect(within(prep).getByRole('button', { name: /View outputs and log/ })).toBeInTheDocument()
    const audience = screen.getAllByTestId('kt-lane').find((l) => l.dataset.role === 'audience')!
    expect(within(audience).queryByText('Tool')).toBeNull()
  })
})

describe('outputs of a tool node', () => {
  test('a tool node: no agent, rounds of kind tool', () => {
    expect(isToolLane(lane(fanoutBoard(), 'prep'))).toBe(true)
    expect(isToolLane(lane(fanoutBoard(), 'audience'))).toBe(false)
    expect(logText('```\nPrep: environment check passed\nInventory: 16 forms\n```')).toBe('Prep: environment check passed\nInventory: 16 forms')
    expect(logText('A line without a fence')).toBe('A line without a fence')
  })

  test('its outputs drawer shows the end of its log in a monospace block, and the command it ran', async () => {
    const user = userEvent.setup()
    const out: RoleOutput = {
      run: 'r1006a', role: 'prep', title: 'Prep', emoji: '', status: 'merged', branch: 'team/r1006a/prep', folder: null, base: 'abc1234', head: 'def5678', writable: ['docs/0-prep.md'], files: [], ended: false,
      attempts: [{ n: 1, kind: 'tool', label: 'Environment check and capability inventory', agent: null, started: 100, ended: 101, credits: null, error: null, summary: 'Prep finished', task: 'python3 tools/steps.py prep .',
        reply: '```\n[prep] ffmpeg 7.1 ok\n[prep] Inventory: Verified 3, Can do 9, Needs parts 4\n```', calls: [], live: false }],
    }
    setApiRoutes({ [`GET ${API}/board*`]: () => clone(fanoutBoard()), [`GET ${API}/runs/r1006a/roles/prep`]: () => clone(out) })
    render(<TeamPage pollMs={60_000} />)
    const prep = (await screen.findAllByTestId('kt-lane')).find((l) => l.dataset.role === 'prep')!
    await user.click(within(prep).getByRole('button', { name: /View outputs and log/ }))
    const drawer = await screen.findByTestId('kt-outputs')
    expect(within(drawer).getByText('Tool')).toBeInTheDocument()
    await user.click(within(drawer).getByRole('tab', { name: 'Run log' }))
    const log = await within(drawer).findByTestId('kt-tool-log')
    expect(log.tagName).toBe('PRE')
    expect(log).toHaveClass('kt-mono')
    expect(log.textContent).toBe('[prep] ffmpeg 7.1 ok\n[prep] Inventory: Verified 3, Can do 9, Needs parts 4')
    expect(within(drawer).queryByTestId('markdown')).toBeNull()
    await user.click(within(drawer).getByRole('tab', { name: 'Command run' }))
    expect(drawer).toHaveTextContent('python3 tools/steps.py prep .')
  })
})
