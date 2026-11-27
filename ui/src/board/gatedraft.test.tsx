import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { GateDialog } from './Header'
import type { GateQuestion } from '../types'

const q1: GateQuestion = { id: '1', q: 'Which story to make?', multi: true, branch: true, recommend: 'A', why: '', options: [
  { key: 'A', text: 'Thirty-six months', label: 'Thirty-six months', form: 'screen-story' }, { key: 'B', text: '71%', label: 'Dropped to 71%' }, { key: 'C', text: 'Is it reliable?', label: 'Is it reliable?' }] }

test('picks survive the dialog being closed and opened again, and the button says how many films will be made', async () => {
  const user = userEvent.setup()
  const { unmount } = render(<GateDialog draftKey="r1:pitch:approve" label="Pick the story" decision="approve" questions={[q1]} onConfirm={async () => {}} onCancel={() => {}} />)
  expect(screen.getByRole('button', { name: 'Confirm approval (make 1 film)' })).toBeInTheDocument()
  await user.click(screen.getByRole('checkbox', { name: /C\./ }))
  expect(screen.getByRole('button', { name: 'Confirm approval (make 2 films)' })).toBeInTheDocument()
  unmount() // the board reloaded and the dialog was mounted again
  const onConfirm = vi.fn(async () => {})
  render(<GateDialog draftKey="r1:pitch:approve" label="Pick the story" decision="approve" questions={[q1]} onConfirm={onConfirm} onCancel={() => {}} />)
  expect(screen.getByRole('button', { name: 'Confirm approval (make 2 films)' })).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Confirm approval (make 2 films)' }))
  expect(onConfirm).toHaveBeenCalledWith('', { 1: ['A', 'C'] })
  unmount()
  render(<GateDialog draftKey="r1:pitch:approve" label="Pick the story" decision="approve" questions={[q1]} onConfirm={onConfirm} onCancel={() => {}} />)
  expect(screen.getByRole('button', { name: 'Confirm approval (make 1 film)' })).toBeInTheDocument() // sent: the draft is gone
})

test('G0 as the director writes it: pick A and C in the branch question, a style, and own words for the third', async () => {
  const q2: GateQuestion = { id: '2', q: 'Which style?', recommend: 'A', why: '', options: [{ key: 'A', text: 'Late night', sample: 'vdlc-story-b-0217' }, { key: 'B', text: 'Explainer' }] }
  const q3: GateQuestion = { id: '3', q: 'Is this the line?', recommend: 'A', why: '', options: [{ key: 'A', text: 'Yes' }, { key: 'B', text: 'Not quite' }] }
  const user = userEvent.setup()
  const onConfirm = vi.fn(async () => {})
  render(<GateDialog label="Pick the story" decision="approve" questions={[q1, q2, q3]} onConfirm={onConfirm} onCancel={() => {}} />)
  const g1 = screen.getByRole('group', { name: 'Decision 1' })
  await user.click(within(g1).getByRole('checkbox', { name: /C\./ }))
  const g3 = screen.getByRole('group', { name: 'Decision 3' })
  await user.click(within(g3).getByRole('radio', { name: 'Other' }))
  await user.type(within(g3).getByRole('textbox'), 'My own line')
  await user.click(screen.getByRole('button', { name: /Confirm approval/ }))
  expect(onConfirm).toHaveBeenCalledWith('', { 1: ['A', 'C'], 2: { choice: 'A', text: '' }, 3: { choice: 'other', text: 'My own line' } })
})
