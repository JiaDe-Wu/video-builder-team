/** The asset library window: assets (filter, search, tick, then accept or send back; sending back needs a reason), components (stills and recipe cards), forms (readiness, missing parts marked),
 * statistics (typical time and credits per node of the current version, the other version for reference). Opened by the header button; on an empty board, from the Sample films shelf. */
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import type { ReviewResult } from '../types'
import { apiCalls, apiError, setApiRoutes, useAppApi } from '../test/stubs/app-sdk'
import { ASSETS, COMPONENTS, FORMS, STATS, clone, emptyBoard, libraryAssets, runningBoard } from '../test/fixtures'
import VideoTeamApp from '../main'
import { LibraryWindow, fmtMin, needMissing } from './Library'
import { paths } from './format'

const API = '/api/apps/video-builder-team'
const LIB = `${API}/library`
const reviews = () => apiCalls.filter((c) => c.method === 'POST' && c.path === paths.libReview())
const assetGets = () => apiCalls.filter((c) => c.method === 'GET' && c.path.startsWith(`${LIB}/assets`)).map((c) => c.path)

function serve(extra: Record<string, (body: unknown, path: string) => unknown> = {}) {
  setApiRoutes({
    [`GET ${API}/board*`]: () => clone(runningBoard()),
    [`GET ${API}/samples`]: () => ({ samples: [], error: '' }),
    [`GET ${LIB}/assets*`]: (_b, path) => libraryAssets(path),
    [`POST ${LIB}/assets/review`]: (body): ReviewResult => {
      const { ids, decision, note, by } = body as { ids: string[]; decision: 'accept' | 'reject'; note: string; by: string }
      const status = decision === 'accept' ? 'accepted' : 'deprecated'
      return { decision, status, by, note, output: '', items: ASSETS.filter((a) => ids.includes(a.id)).map((a) => ({ ...clone(a), status, review: { by, at: '2026-11-02', note } })) }
    },
    [`GET ${LIB}/components`]: () => clone(COMPONENTS),
    [`GET ${LIB}/components/spring/card`]: () => ({ name: 'spring', card: 'knowledge/recipes/hf-spring.md', title: 'Closed-form spring', text: '# Closed-form spring\n\n- uses `HF.springEase`\n\n| Preset | Value |\n|---|---|\n| MORPH | [15, 0.84] |' }),
    [`GET ${LIB}/forms`]: () => clone(FORMS),
    [`GET ${LIB}/stats`]: () => clone(STATS),
    ...extra,
  })
}

const openLibrary = async (user: ReturnType<typeof userEvent.setup>) => {
  render(<VideoTeamApp pollMs={60_000} />)
  await screen.findByTestId('kt-previews')
  await user.click(within(document.querySelector('.kt-top') as HTMLElement).getByRole('button', { name: 'Asset library' }))
  return screen.findByTestId('kt-library')
}

describe('assets', () => {
  test('Asset library opens from the header beside Sample films: the counts by type and state, the cards, an audio card plays its file', async () => {
    const user = userEvent.setup()
    serve()
    const win = await openLibrary(user)
    const cards = await within(win).findAllByTestId('kt-asset')
    expect(cards).toHaveLength(5)
    expect(within(win).getByRole('list', { name: 'Counts by type' })).toHaveTextContent('Character 2To review 2')
    expect(within(win).getByRole('list', { name: 'Counts by type' })).toHaveTextContent('Sound effect 1Deprecated 1')
    const [ok, bad, bg, music, sfx] = cards
    expect(ok.querySelector('img')!.getAttribute('src')).toBe(paths.libThumb('char.lib.analyst_01'))
    expect(ok).toHaveTextContent('To review')
    expect(ok).toHaveTextContent('Automatic checks: all 3 passed')
    expect(bad).toHaveTextContent('Automatic checks: 1/3 failed: No transparent background')
    expect(bg).toHaveTextContent('Accepted')
    expect(bg).toHaveTextContent('Alex Reviewer (2026-11-01): The meeting room is good enough')
    const audio = within(music).getByTestId('kt-asset-audio')
    expect(audio.getAttribute('src')).toBe(paths.libFile('music.lib.fanfare'))
    expect(music.querySelector('img.is-wave')!.getAttribute('src')).toBe(paths.libThumb('music.lib.fanfare'))
    expect(sfx).toHaveTextContent('The registered file is not on this Mac')
    expect(within(sfx).queryByTestId('kt-asset-audio')).toBeNull()
    // an image opens large: its original
    await user.click(within(ok).getByRole('button', { name: 'View large: char.lib.analyst_01' }))
    expect(screen.getByTestId('kt-viewer').querySelector('img')!.getAttribute('src')).toBe(paths.libFile('char.lib.analyst_01'))
    await user.keyboard('{Escape}')
    expect(screen.queryByTestId('kt-viewer')).toBeNull()
    expect(screen.getByTestId('kt-library')).toBeInTheDocument() // Esc closed the viewer only
    await user.click(within(win).getByRole('button', { name: 'Close asset library' }))
    expect(screen.queryByTestId('kt-library')).toBeNull()
  })

  test('the filters and the search go into the query; a type chip picks that type', async () => {
    const user = userEvent.setup()
    serve()
    render(<LibraryWindow api={useAppApi()} onClose={() => {}} />)
    await screen.findAllByTestId('kt-asset')
    expect(assetGets()).toEqual([`${LIB}/assets?limit=60`])
    await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'draft')
    await waitFor(() => expect(assetGets().at(-1)).toBe(`${LIB}/assets?status=draft&limit=60`))
    expect(await screen.findAllByTestId('kt-asset')).toHaveLength(3)
    await user.selectOptions(screen.getByRole('combobox', { name: 'World' }), 'brand-beat')
    await waitFor(() => expect(assetGets().at(-1)).toBe(`${LIB}/assets?status=draft&world=brand-beat&limit=60`))
    await waitFor(() => expect(screen.getAllByTestId('kt-asset').map((c) => c.dataset.id)).toEqual(['music.lib.fanfare']))
    await user.selectOptions(screen.getByRole('combobox', { name: 'World' }), '')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), '')
    await user.type(screen.getByRole('searchbox', { name: 'Search assets' }), 'analyst')
    await waitFor(() => expect(assetGets().at(-1)).toBe(`${LIB}/assets?q=analyst&limit=60`))
    await waitFor(() => expect(screen.getAllByTestId('kt-asset')).toHaveLength(2))
    await user.click(screen.getByRole('button', { name: /^Character 2/ }))
    await waitFor(() => expect(assetGets().at(-1)).toBe(`${LIB}/assets?type=character&q=analyst&limit=60`))
    expect(screen.getByRole('combobox', { name: 'Type' })).toHaveValue('character')
  })

  test('Accept sends the picked ids, the decision and who made it; Send back needs a note and goes as reject', async () => {
    const user = userEvent.setup()
    serve()
    render(<LibraryWindow api={useAppApi()} onClose={() => {}} />)
    const cards = await screen.findAllByTestId('kt-asset')
    const accept = screen.getByRole('button', { name: 'Accept' })
    expect(accept).toBeDisabled() // nothing picked
    await user.click(within(cards[1]).getByRole('checkbox', { name: 'Select char.lib.analyst_02' }))
    await user.click(within(cards[0]).getByRole('checkbox', { name: 'Select char.lib.analyst_01' }))
    expect(screen.getByRole('group', { name: 'Batch review' })).toHaveTextContent('2 selected')
    await user.click(accept)
    expect(screen.getByRole('alert')).toHaveTextContent('Fill in who accepted it')
    expect(reviews()).toHaveLength(0)
    await user.type(screen.getByRole('textbox', { name: 'Accepted by' }), 'Alex Reviewer')
    await user.click(accept)
    // in the list's order, not the order they were ticked in
    await waitFor(() => expect(reviews().map((c) => c.body)).toEqual([{ ids: ['char.lib.analyst_01', 'char.lib.analyst_02'], decision: 'accept', note: '', by: 'Alex Reviewer' }]))
    expect(await screen.findByText('Accepted 2, registered as "Accepted"')).toBeInTheDocument()
    expect(localStorage.getItem('video-builder-team:signer')).toBe('Alex Reviewer')

    const music = (await screen.findAllByTestId('kt-asset')).find((c) => c.dataset.id === 'music.lib.fanfare')!
    await user.click(within(music).getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: 'Send back' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Sending back needs a reason')
    expect(screen.getByRole('textbox', { name: 'Note' })).toHaveFocus()
    expect(reviews()).toHaveLength(1)
    await user.type(screen.getByRole('textbox', { name: 'Note' }), 'Does not fit the brand color')
    await user.click(screen.getByRole('button', { name: 'Send back' }))
    await waitFor(() => expect(reviews()[1]?.body).toEqual({ ids: ['music.lib.fanfare'], decision: 'reject', note: 'Does not fit the brand color', by: 'Alex Reviewer' }))
    expect(await screen.findByText('Sent back 1, registered as "Deprecated"')).toBeInTheDocument()
  })

  test('what the backend says when it refuses is shown (its note_required for a reject)', async () => {
    const user = userEvent.setup()
    serve({ [`POST ${LIB}/assets/review`]: () => { throw apiError(400, 'note_required', 'Rejecting and deprecating need a reason (note)') } })
    localStorage.setItem('video-builder-team:signer', 'Alex Reviewer')
    render(<LibraryWindow api={useAppApi()} onClose={() => {}} />)
    const cards = await screen.findAllByTestId('kt-asset')
    await user.click(within(cards[0]).getByRole('checkbox'))
    await user.type(screen.getByRole('textbox', { name: 'Note' }), ' x ')
    await user.click(screen.getByRole('button', { name: 'Send back' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Rejecting and deprecating need a reason (note) (400)')
  })
})

describe('components, forms, statistics', () => {
  test('Components: a card per component with its still; one opens its recipe card; one without a card says so', async () => {
    const user = userEvent.setup()
    serve()
    render(<LibraryWindow api={useAppApi()} onClose={() => {}} />)
    await user.click(screen.getByRole('button', { name: 'Components' }))
    const comps = await screen.findAllByTestId('kt-comp')
    expect(comps).toHaveLength(2)
    expect(comps[0].querySelector('img')!.getAttribute('src')).toBe(paths.libPreview('spring'))
    expect(comps[0]).toHaveTextContent('2.4 s')
    expect(within(comps[0]).getByText('HF.springEase').tagName).toBe('CODE') // the README's backticks
    expect(comps[1]).toHaveTextContent('Not in the component sample')
    await user.click(comps[0])
    const card = await screen.findByTestId('kt-comp-card')
    expect(await within(card).findByTestId('markdown')).toHaveTextContent('| MORPH | [15, 0.84] |')
    expect(card).toHaveTextContent('knowledge/recipes/hf-spring.md')
    expect(card).toHaveTextContent('still at 2.43 s, compositions/s1.html')
    await user.click(within(card).getByRole('button', { name: '‹ All components' }))
    await user.click((await screen.findAllByTestId('kt-comp'))[1])
    expect(await screen.findByText('This component has no recipe card yet.')).toBeInTheDocument()
    expect(apiCalls.filter((c) => c.path.includes('/card')).map((c) => c.path)).toEqual([paths.libCard('spring')])
    // back to Assets: the part kept what it had (no second read)
    await user.click(screen.getByRole('button', { name: 'Assets' }))
    expect(screen.getAllByTestId('kt-asset')).toHaveLength(5)
    expect(assetGets()).toHaveLength(1)
  })

  test('Forms: each form with its level, samples, cards and components; a missing need is marked', async () => {
    const user = userEvent.setup()
    serve()
    render(<LibraryWindow api={useAppApi()} onClose={() => {}} />)
    await user.click(screen.getByRole('button', { name: 'Forms' }))
    expect(await screen.findByTestId('kt-forms-summary')).toHaveTextContent('3 forms: Verified 1 · Can do 0 · Needs parts 2 · inventory taken 2026-11-02 00:52')
    const rows = screen.getAllByTestId('kt-form-row')
    expect(rows.map((r) => r.dataset.form)).toEqual(['concept-explainer', 'character-fable', 'beat-montage'])
    expect(rows[0]).toHaveTextContent('Verified')
    expect(within(rows[0]).getByText('series1-verify-60s', { selector: 'td.kt-forms-samples code' })).toBeInTheDocument()
    expect(rows[0]).toHaveTextContent('2 spring, roll-number')
    const fable = within(rows[1]).getAllByRole('listitem')
    expect(fable.map((li) => [li.textContent, li.classList.contains('is-missing')])).toEqual([['Narration voiceover: have', false], ['Cartoon character: module', true]])
    expect(within(rows[2]).getByText('Live footage: none')).toHaveClass('is-missing')
    expect(needMissing(FORMS.rows[2], FORMS.rows[2].needs[0])).toBe(true)
  })

  test('Statistics: the current version first, each node’s typical minutes and credits; the other version for reference', async () => {
    const user = userEvent.setup()
    serve()
    render(<LibraryWindow api={useAppApi()} onClose={() => {}} />)
    await user.click(screen.getByRole('button', { name: 'Statistics' }))
    const v2 = await screen.findByTestId('kt-stats-v2')
    expect(v2).toHaveTextContent('v2 (31 nodes) · 2 runs · to the Kickoff gate 7.2 min, 43.1 credits · whole run 96 min (team working 61 min), 140 credits')
    const rows = within(v2).getAllByTestId('kt-stats-row')
    expect(rows.map((r) => Array.from(r.querySelectorAll('td')).map((td) => td.textContent))).toEqual([
      ['Prep prep', 'Tool', '2', '1 s', 'none', '1', '0%', '100%'],
      ['Producer brief', 'agent', '2', '1.5 min', '2.9', '1', '0%', '100%'],
      ['Creative proposal proposalGate Kickoff', 'agent', '2', '12 min', '18.3', '2', '50%', '100%'],
    ])
    const v1 = screen.getByTestId('kt-stats-v1')
    expect(v1.closest('details')).not.toBeNull()
    expect(v1.closest('details')!.querySelector('summary')).toHaveTextContent('v1 (33 nodes) (reference')
    expect(fmtMin(0.91)).toBe('55 s')
  })

  test('the empty board opens it from the Sample films shelf', async () => {
    const user = userEvent.setup()
    serve({ [`GET ${API}/board*`]: () => emptyBoard() })
    render(<VideoTeamApp pollMs={60_000} />)
    const shelf = await screen.findByTestId('kt-shelf')
    await user.click(within(shelf).getByRole('button', { name: 'Asset library' }))
    expect(await within(await screen.findByTestId('kt-library')).findAllByTestId('kt-asset')).toHaveLength(5)
  })

  test('no repository configured: each part says what the backend said', async () => {
    const user = userEvent.setup()
    const none = () => { throw apiError(503, 'no_repo', 'Repository not found: VDLC_REPO in the team file starter_vars is not set or the folder is missing') }
    serve({ [`GET ${LIB}/assets*`]: none, [`GET ${LIB}/stats`]: none })
    render(<LibraryWindow api={useAppApi()} onClose={() => {}} />)
    expect(await screen.findByRole('alert')).toHaveTextContent('The asset library could not be read: Repository not found')
    await user.click(screen.getByRole('button', { name: 'Statistics' }))
    expect(await within(screen.getByTestId('kt-lib-stats')).findByRole('alert')).toHaveTextContent('The run statistics could not be run: Repository not found')
  })
})
