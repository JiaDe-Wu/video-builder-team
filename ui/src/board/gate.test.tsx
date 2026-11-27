import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import type { GateQuestion, RoutePick, RouteRole } from '../types'
import { GateDialog, TeamPick, pickPhases } from './Header'
import { BRANCH_Q, videoBoard } from '../test/fixtures'

test('Fill in the preset comment puts the team file’s note in, and Confirm approval sends what is in the box', async () => {
  const user = userEvent.setup()
  const onConfirm = vi.fn(async () => {})
  render(<GateDialog label="Greenlight" decision="approve" preset="Greenlight approved. Shot 6 could be shorter." onConfirm={onConfirm} onCancel={() => {}} />)
  await user.click(screen.getByRole('button', { name: 'Fill in the preset comment' }))
  expect(screen.getByLabelText('Comment')).toHaveValue('Greenlight approved. Shot 6 could be shorter.')
  expect(screen.queryByRole('button', { name: 'Fill in the preset comment' })).toBeNull()
  await user.click(screen.getByRole('button', { name: /^Confirm approval/ }))
  expect(onConfirm).toHaveBeenCalledWith('Greenlight approved. Shot 6 could be shorter.')
})

test('a gate shows its What to check line, except while discussing', () => {
  const tip = 'What to check: does the ending land on the core value?'
  const { unmount } = render(<GateDialog label="Watch the film" tip={tip} decision="revise" onConfirm={async () => {}} onCancel={() => {}} />)
  expect(screen.getByTestId('kt-gate-tip')).toHaveTextContent(tip)
  unmount()
  render(<GateDialog label="Watch the film" tip={tip} decision="discuss" onConfirm={async () => {}} onCancel={() => {}} />)
  expect(screen.queryByTestId('kt-gate-tip')).toBeNull()
})

test('a review gate shows the review, and Send back fills in its own preset (who is sent back, and why)', async () => {
  const user = userEvent.setup()
  const onConfirm = vi.fn(async () => {})
  const back = 'Sent back as the review says.\nSend back: Screenwriter. Replace the numbers in unit 4 with sourced ones.'
  render(<GateDialog label="Script lock" decision="revise" preset={back} report="Ready to ship; the numbers in unit 4 need their sources checked once more" example="Producer" onConfirm={onConfirm} onCancel={() => {}} />)
  expect(screen.getByText(/Ready to ship; the numbers in unit 4 need their sources checked once more/)).toBeInTheDocument()
  expect(screen.getByRole('dialog')).toHaveTextContent('"Send back: Producer"')
  expect(screen.queryByTestId('kt-gate-risk')).toBeNull() // no "risks caught": the run keeps none
  await user.click(screen.getByRole('button', { name: 'Fill in the preset comment' }))
  await user.click(screen.getByRole('button', { name: 'Confirm send back' }))
  expect(onConfirm).toHaveBeenCalledWith(back.trim())
})

test('over a review that still says Needs changes, approving is overruling it: it takes a reason', async () => {
  const user = userEvent.setup()
  const onConfirm = vi.fn(async () => {})
  render(<GateDialog label="Sign-off" decision="approve" overrule report="Needs changes: shot 3 has no product UI" onConfirm={onConfirm} onCancel={() => {}} />)
  expect(screen.getByText('Approve Sign-off anyway')).toBeInTheDocument()
  expect(screen.getByText('The review still says Needs changes:')).toBeInTheDocument()
  expect(screen.getByRole('dialog')).toHaveTextContent('the later roles carry on')
  await user.click(screen.getByRole('button', { name: 'Confirm overrule and approve' }))
  expect(onConfirm).not.toHaveBeenCalled()
  expect(screen.getByRole('alert')).toHaveTextContent('overruling it requires a reason')
  await user.type(screen.getByLabelText('Comment'), 'I accept the risk; the UI comes in the next version')
  await user.click(screen.getByRole('button', { name: 'Confirm overrule and approve' }))
  expect(onConfirm).toHaveBeenCalledWith('I accept the risk; the UI comes in the next version')
})

test('sending it back over such a review needs no note: the members the review named do one more round', async () => {
  const user = userEvent.setup()
  const onConfirm = vi.fn(async () => {})
  render(<GateDialog label="Sign-off" decision="revise" overrule report="Needs changes: shot 3" onConfirm={onConfirm} onCancel={() => {}} />)
  expect(screen.getByText('Send back Sign-off for another round')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Confirm send back' }))
  expect(onConfirm).toHaveBeenCalledWith('')
})

test('approving answers each question: the answers go with the note', async () => {
  const user = userEvent.setup()
  const onConfirm = vi.fn(async () => {})
  render(<GateDialog label="Kickoff" decision="approve" questions={[{ id: '1', q: 'Which direction?', options: [{ key: 'A', text: 'Misdirection and reversal' }, { key: 'B', text: 'Analogy and fable' }], recommend: 'B', why: 'Easiest for sales to retell' }]} onConfirm={onConfirm} onCancel={() => {}} />)
  const q = within(screen.getByTestId('kt-gate-questions')).getByRole('group', { name: 'Decision 1' })
  expect(within(q).getByRole('radio', { name: /B\. Analogy and fable/ })).toBeChecked()
  await user.click(within(q).getByRole('radio', { name: /A\. Misdirection and reversal/ }))
  expect(q).toHaveTextContent('differs from the recommendation (B)')
  await user.click(screen.getByRole('button', { name: /^Confirm approval/ }))
  expect(onConfirm).toHaveBeenCalledWith('', { 1: { choice: 'A', text: '' } })
})

test('a gate shows the documents of its phase, and in a Discuss what each side said and whether it changed its documents', async () => {
  const user = userEvent.setup()
  const onOpen = vi.fn()
  render(<GateDialog label="Kickoff" who="Kickoff pack" decision="discuss" outputs={[{ key: 'form', title: 'Creative proposal', icon: 'director', onOpen }, { key: 'g0-pack', title: 'Kickoff pack', icon: 'prep', onOpen }]}
    talk={[{ who: 'person', text: 'Why is Route 3 not recommended?', at: 1, changed: null }, { who: 'agent', text: 'The object view needs 8 or more shots, which 60 seconds cannot hold; already written into the stage combination table.', at: 2, changed: true }]} onConfirm={async () => {}} onCancel={() => {}} />)
  expect(screen.getByText('Discuss Kickoff')).toBeInTheDocument()
  expect(screen.getByText(/Kickoff pack will answer/)).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: /Creative proposal ↗/ }))
  expect(onOpen).toHaveBeenCalled()
  const talk = screen.getByTestId('kt-gate-talk')
  expect(within(talk).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['YouWhy is Route 3 not recommended?', 'Kickoff packThe object view needs 8 or more shots, which 60 seconds cannot hold; already written into the stage combination table.(changed the document)'])
  expect(screen.queryByRole('button', { name: 'Fill in the preset comment' })).toBeNull()
})

test('the proposal at the Kickoff gate says whom it leaves out this run', () => {
  render(<GateDialog label="Kickoff" decision="approve" split={[{ key: 'script', title: 'Screenwriter', icon: 'script', assignment: 'The script, 6 units' }]} skips={[{ key: 'beats', title: 'Beat timing', why: 'This film uses read-through timing' }]} onConfirm={async () => {}} onCancel={() => {}} />)
  const out = screen.getByTestId('kt-gate-skips')
  expect(within(out).getByText(/left out this run: This film uses read-through timing/)).toBeInTheDocument()
  expect(within(out).getByText(/After approval they sit this run out/)).toBeInTheDocument()
})

const role = (key: string, title: string, phase: string, stage: string, member: string, extra: Partial<RouteRole> = {}): RouteRole =>
  ({ key, title, phase, stage, aidlc_agent: member, member, icon: key, assignment: '', gate: false, on_crew: true, ...extra })
const pick = (roles: RouteRole[]): RoutePick => ({
  team: { file: 'team-video.json', name: 'Video Builder team', scope: 'video', keywords: [], priority: 50, fallback: false, official_stages: null, needs_source: false, starter: null, source: null,
    roles, agents: [], stages: [], extra_stages: [], extra_note: '' },
  matched: ['short film'], why: '', others: [], roster: [], teams: [],
})

test('the start form says an optional post whose member is not on Crew sits the run out; another one waits for it', () => {
  render(<TeamPick pick={pick([role('voice', 'Voice Director', 'production', '3.1 Voiceover and subtitles', 'vdlc-voice-director', { optional: true, on_crew: false }), role('qa', 'QA', 'production', '3.7 Technical check', 'vdlc-qa', { on_crew: false })])} />)
  expect(screen.getByTestId('kt-pick-unhired')).toHaveTextContent("Voice Director not added yet, sitting this run out (add vdlc-voice-director on Crew's Agents page, then hand the work to the team again to bring them in)")
  expect(screen.getByText(/QA not in the team yet/)).toHaveTextContent('if not added, the run stops and waits when its turn comes')
})

test('the preview goes by the run’s phases; before any run has brought them, by the numbers its stages start with', () => {
  const roles = [role('prep', 'Prep', 'prep', '0.1 Create project', 'vdlc-line-producer'), role('audience', 'Producer', 'development', '1.1 Audience and purpose', 'vdlc-producer')]
  expect(pickPhases(roles, videoBoard().run!.phases).map((g) => `${g.n} ${g.title}`)).toEqual(['0 Prep', '1 Kickoff and script'])
  expect(pickPhases(roles, []).map((g) => g.title)).toEqual(['Phase 0', 'Phase 1'])
  render(<TeamPick pick={pick(roles)} experts={videoBoard().run!.experts} />)
  expect(screen.getByTestId('kt-pick')).toHaveTextContent('Video Builder team · 2 roles · 2 members')
})

describe('multi-choice and branch questions', () => {
  const multi: GateQuestion = { id: '2', q: 'Which versions should be made?', multi: true, recommend: 'A,C', why: 'Sales needs landscape and portrait', options: [{ key: 'A', text: 'Landscape 16:9' }, { key: 'B', text: 'Square 1:1' }, { key: 'C', text: 'Portrait 9:16' }] }
  const single: GateQuestion = { id: '1', q: 'How long?', options: [{ key: 'A', text: '60 s' }, { key: 'B', text: '90 s' }], recommend: 'B', why: '' }

  test('a multi question is checkboxes, its recommendation ticked; it takes one pick at least; its answer goes as a list', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn(async () => {})
    render(<GateDialog label="Kickoff" decision="approve" questions={[single, multi]} onConfirm={onConfirm} onCancel={() => {}} />)
    const q = within(screen.getByTestId('kt-gate-questions')).getByRole('group', { name: 'Decision 2' })
    expect(within(q).getAllByRole('checkbox').map((c) => (c as HTMLInputElement).checked)).toEqual([true, false, true])
    expect(within(q).queryByRole('radio')).toBeNull()
    expect(within(q).queryByText('Other')).toBeNull()
    await user.click(within(q).getByRole('checkbox', { name: /A\. Landscape/ }))
    await user.click(within(q).getByRole('checkbox', { name: /C\. Portrait/ }))
    await user.click(screen.getByRole('button', { name: /^Confirm approval/ }))
    expect(onConfirm).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Decision 2: pick at least one')
    await user.click(within(q).getByRole('checkbox', { name: /C\. Portrait/ }))
    await user.click(within(q).getByRole('checkbox', { name: /B\. Square/ }))
    expect(q).toHaveTextContent('differs from the recommendation (A, C)')
    await user.click(screen.getByRole('button', { name: /^Confirm approval/ }))
    // in the options' order, whatever order they were ticked in; the single question keeps its {choice, text}
    expect(onConfirm).toHaveBeenCalledWith('', { 1: { choice: 'B', text: '' }, 2: ['B', 'C'] })
  })

  test('a branch question says what several picks do, names each branch and its form, and says how many branches approving makes', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn(async () => {})
    render(<GateDialog label="Kickoff" decision="approve" questions={[BRANCH_Q]} onConfirm={onConfirm} onCancel={() => {}} />)
    const q = screen.getByRole('group', { name: 'Decision 1' })
    expect(q).toHaveTextContent('Tick several directions to open that many branches, made in parallel up to the animatic and then compared; tick one and the run goes on as usual')
    const a = within(q).getByRole('checkbox', { name: /A\. Misdirection and reversal/ }).closest('label')!
    expect(within(a).getByText('Branch A Referee seat')).toBeInTheDocument()
    expect(within(a).getByText('Form concept-explainer')).toBeInTheDocument()
    // an option without a label is named as the engine names its branch: its key and the start of its text
    expect(within(within(q).getByRole('checkbox', { name: /C\. Object view/ }).closest('label')!).getByText('Branch C Object v')).toBeInTheDocument()
    expect(screen.getByTestId('kt-gate-picks')).toHaveTextContent('Ticked B')
    await user.click(within(q).getByRole('checkbox', { name: /A\. Misdirection and reversal/ }))
    expect(screen.getByTestId('kt-gate-picks')).toHaveTextContent('2 ticked: after approval it splits into 2 branches (Branch A Referee seat, Branch B Fable)')
    await user.click(screen.getByRole('button', { name: /^Confirm approval/ }))
    expect(onConfirm).toHaveBeenCalledWith('', { 1: ['A', 'B'] })
  })
})
