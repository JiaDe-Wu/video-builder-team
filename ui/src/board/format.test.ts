import { describe, expect, it } from 'vitest'
import { runningBoard } from '../test/fixtures'
import { clip, fmtAgo, fmtBytes, fmtClock, fmtCredits, fmtSpan, fmtStamp, mediaAt, parseScore, textWidth, waitingText } from './format'
import { continuation } from './hooks'

describe('format', () => {
  it('formats clocks, spans and ages', () => {
    expect(fmtClock(5)).toBe('0:05')
    expect(fmtClock(1500)).toBe('25:00')
    expect(fmtClock(3723)).toBe('1:02:03')
    expect(fmtSpan(45)).toBe('45 s')
    expect(fmtSpan(1400)).toBe('23 min')
    expect(fmtSpan(3900)).toBe('1 h 5 min')
    expect(fmtAgo(2)).toBe('just now')
    expect(fmtAgo(31)).toBe('31 s ago')
    expect(fmtAgo(185)).toBe('3 min ago')
    expect(fmtCredits(null)).toBe('—')
    expect(fmtCredits(66.5)).toBe('66.5')
  })

  it('formats the size and time of a file of Film and stills; a millisecond time is taken as such', () => {
    expect(fmtBytes(820)).toBe('820 B')
    expect(fmtBytes(36_000)).toBe('35 KB')
    expect(fmtBytes(21_300_000)).toBe('20.3 MB')
    const t = new Date(2026, 10, 1, 14, 5).getTime() / 1000
    expect(fmtStamp(t)).toBe('11-01 14:05')
    expect(fmtStamp(t * 1000)).toBe('11-01 14:05')
    expect(mediaAt({ mtime: t * 1000 })).toBe(t)
  })

  it('says what a waiting lane waits for: its dependencies not merged yet', () => {
    const r = runningBoard().run!
    const edit = r.roles.find((l) => l.key === 'edit')!
    expect(waitingText(edit, r.roles)).toBe('Waiting for Motion Designer, Composer and Sound Designer')
    expect(waitingText({ depends_on: ['g2-pack', 'voice'] }, r.roles)).toBe('Upstream all merged, starting shortly')
  })

  it('parses a check event score and clips by rendered width', () => {
    expect(parseScore('Checks 7/12')).toEqual({ passed: 7, total: 12 })
    expect(parseScore('Checks 0/12: no shots yet, all red')).toEqual({ passed: 0, total: 12 })
    expect(parseScore('no score')).toBeNull()
    expect(clip('Waiting for Motion Designer, Composer and Sound Designer', 8)).toMatch(/…$/)
    expect(textWidth(clip('Editing compositions/shot-03.html and much more text', 12))).toBeLessThanOrEqual(12)
  })
})

describe('continuation (the typewriter types only what is new)', () => {
  it('finds the new end of a growing or sliding tail', () => {
    expect(continuation('abc', 'abcdef')).toEqual(['abc', 'def'])
    const prev = 'the agent is writing a long line about SHOT-3 and'
    const next = 'is writing a long line about SHOT-3 and then SHOT-4'
    expect(continuation(prev, next)).toEqual(['is writing a long line about SHOT-3 and', ' then SHOT-4'])
    expect(continuation('something else entirely', 'a new text altogether')).toBeNull()
    expect(continuation('same', 'same')).toEqual(['same', ''])
  })
})
