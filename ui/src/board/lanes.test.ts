import { describe, expect, it } from 'vitest'
import type { TestCase } from '../types'
import { groupCases } from './Lanes'

const tc = (id: string, ac: string | null, status: TestCase['status']): TestCase => ({ id, ac, name: `${ac ?? id}: case ${id}`, file: 'checks/motion-designer/shots.test.mjs', status, owner: 'motion', ms: 1, message: status === 'fail' ? 'Shot 3 has no product UI' : null })

describe('owned checks on a role card', () => {
  it('one chip per check id, red when any of its cases fails, with the case count', () => {
    const g = groupCases([tc('a', 'SHOT-1', 'pass'), tc('b', 'SHOT-1', 'fail'), tc('c', 'SHOT-1', 'pass'), tc('d', 'SHOT-2', 'pass'), tc('e', null, 'skip')])
    expect(g.map((x) => [x.key, x.status, x.count])).toEqual([['SHOT-1', 'fail', 3], ['SHOT-2', 'pass', 1], ['e: case e', 'skip', 1]])
    expect(g[0].titles[1]).toBe('✗ SHOT-1: case b: Shot 3 has no product UI')
  })
})
