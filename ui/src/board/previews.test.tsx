/** The pictures card strip and the Sample films: one card per stage in the film's order of progress, films shown by poster frame, click to step through and play in an overlay; the sample films are laid out directly
 * on an empty board, and with a run they open from a button as a card window. */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import VideoTeamApp from '../main'
import { setApiRoutes } from '../test/stubs/app-sdk'
import { clone, emptyBoard, runningBoard, videoBoard } from '../test/fixtures'
import type { Board, SampleList } from '../types'
import { paths } from './format'
import { byStage, PreviewStrip } from './Previews'

const API = '/api/apps/video-builder-team'
const SAMPLES: SampleList = {
  error: '',
  samples: [
    { id: 'vdlc-hf-kit-demo', n: 8, date: '2026-11-01', title: 'Bedrock AgentCore evaluation: measure first whether the agent answers well', line: 'Component library check film', form: '', form_name: '', group: '',
      world: 'flat-infographic', engine: 'hyperframes', duration_s: 26.1, status: 'Sample', angle: '', hook: '', payoff: '', bytes: 1, stills: 4, poster: true },
    { id: 'series1-story-v2', n: 3, date: '2026-10-27', title: 'Series 1 sincere narrative cut', line: 'First person', form: 'first-person-monologue', form_name: 'First-person monologue', group: 'A',
      world: 'cinematic-story', engine: 'canvas-kit', duration_s: 116.2, status: 'Signed off', angle: 'Lived experience and reflection', hook: 'Cold open (a customer asks)', payoff: 'Key line + open question', bytes: 1, stills: 4, poster: true },
  ],
}
const serve = (b: Board, samples: SampleList = SAMPLES) =>
  setApiRoutes({ [`GET ${API}/board*`]: () => clone(b), [`GET ${API}/samples`]: () => clone(samples) })

describe('pictures: what this run has made, one card per stage in the film\'s order of progress', () => {
  test('stages in the film’s order, the newest one of each on its card, a count when there are more', () => {
    const run = runningBoard().run!
    const groups = byStage(run.media)
    expect(groups.map((g) => g.stage)).toEqual(['Directions', 'Storyboard', 'Key frames', 'Animatic', 'Contact sheet'])
    expect(groups.find((g) => g.stage === 'Key frames')!.items).toHaveLength(6)
    render(<PreviewStrip run={run} />)
    const cards = within(screen.getByTestId('kt-previews')).getAllByRole('button', { name: /: / })
    expect(cards.map((c) => c.querySelector('.kt-preview-stage')?.textContent)).toEqual(['Directions', 'Storyboard', 'Key frames', 'Animatic', 'Contact sheet'])
    expect(cards[2]).toHaveTextContent('×6')
    // a cut's card shows its poster frame, a still shows itself
    const cut = run.media.find((m) => m.kind === 'video')!
    expect(cards[3].querySelector('img')!.getAttribute('src')).toBe(paths.poster(run.id, cut.path, cut.mtime))
    expect(cards[3].querySelector('.kt-preview-play')).not.toBeNull()
  })

  test('a card opens the viewer: stills step with ‹ ›, a cut plays, Esc closes', () => {
    const run = runningBoard().run!
    render(<PreviewStrip run={run} />)
    fireEvent.click(screen.getByRole('button', { name: /^Key frames: / }))
    const v = screen.getByTestId('kt-viewer')
    expect(v).toHaveTextContent('1/6')
    fireEvent.click(within(v).getByRole('button', { name: 'Next' }))
    expect(screen.getByTestId('kt-viewer')).toHaveTextContent('2/6')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByTestId('kt-viewer')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /^Animatic: / }))
    expect(screen.getByTestId('kt-viewer-video').getAttribute('poster')).toContain('/poster?path=')
  })

  test('nothing made yet: it says when there will be, and the sample library is a click away', () => {
    const run = videoBoard('none').run!
    let opened = 0
    render(<PreviewStrip run={run} onSamples={() => opened++} />)
    expect(screen.getByTestId('kt-previews-empty')).toHaveTextContent('storyboard contact sheet')
    fireEvent.click(screen.getByRole('button', { name: 'Sample films' }))
    expect(opened).toBe(1)
  })
})

describe('sample films: the films this team has made', () => {
  test('the empty board lays the films out under the form; a card plays its cut with its direction below', async () => {
    serve(emptyBoard())
    render(<VideoTeamApp pollMs={60_000} />)
    const shelf = await screen.findByTestId('kt-shelf')
    const cards = await within(shelf).findAllByTestId('kt-sample')
    expect(cards).toHaveLength(2)
    expect(cards[1]).toHaveTextContent('Series 1 sincere narrative cut')
    expect(cards[1]).toHaveTextContent('Signed off')
    expect(cards[1]).toHaveTextContent('1 min 56 s')
    expect(cards[1].querySelector('img')!.getAttribute('src')).toBe(paths.sample('series1-story-v2', 'poster'))
    fireEvent.click(cards[1])
    const v = screen.getByTestId('kt-viewer')
    expect(screen.getByTestId('kt-viewer-video').getAttribute('src')).toBe(paths.sample('series1-story-v2', 'video'))
    expect(v).toHaveTextContent('Hook: Cold open (a customer asks)')
  })

  test('with a run, Sample films opens a card window; no list says why', async () => {
    serve(runningBoard())
    render(<VideoTeamApp pollMs={60_000} />)
    await screen.findByTestId('kt-previews')
    fireEvent.click(within(document.querySelector('.kt-top') as HTMLElement).getByRole('button', { name: 'Sample films' }))
    const win = await screen.findByTestId('kt-sample-window')
    expect(await within(win).findAllByTestId('kt-sample')).toHaveLength(2)
    fireEvent.click(within(win).getByRole('button', { name: 'Close sample films' }))
    await waitFor(() => expect(screen.queryByTestId('kt-sample-window')).toBeNull())
    serve(emptyBoard(), { samples: [], error: 'No sample film list' })
    render(<VideoTeamApp pollMs={60_000} />)
    expect(await screen.findByText('No sample film list')).toBeInTheDocument()
  })
})
