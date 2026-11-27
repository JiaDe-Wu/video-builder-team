// Video Builder team: run the checks and write the failures, per owning role, into send-back notes build/bounces/<role>.md.
//   node checks/bounce.mjs <project-dir>        exit code: 0 all passed, 3 something sent back
// A send-back note states which check failed, the contract text, the evidence (times, key frames), and which round this is (counted in build/rounds.json; when the contract in spec/ changes, counting restarts and the old counts are kept in _history).
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { readJSON } from './lib.mjs'

const dir = path.resolve(process.argv[2] || '.')
const owners = readJSON(path.join(dir, 'checks/owners.json'), {})
const shots = Object.fromEntries(readJSON(path.join(dir, 'spec/shots.json'), []).map(s => [s.id, s]))
const files = Object.keys(owners)
const res = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...files], { cwd: dir, encoding: 'utf8' })
const tap = res.stdout || ''
// Parse TAP: one sub-test group per file; record the name and error message of each "not ok"
const fails = []
let cur = null
const lines = tap.split('\n')
for (let i = 0; i < lines.length; i++) {
  const ln = lines[i]
  const m = ln.match(/^\s*not ok \d+ - (.*)$/)
  if (m) {
    const name = m[1]
    let msg = ''
    for (let j = i + 1; j < Math.min(lines.length, i + 40); j++) {
      const e = lines[j].match(/^\s*error: \|-?\s*$/) ? null : lines[j].match(/^\s*error: ['"]?(.*?)['"]?$/)
      if (lines[j].match(/^\s*error: \|-?\s*$/)) { msg = (lines[j + 1] || '').trim() + ' ' + (lines[j + 2] || '').trim(); break }
      if (e) { msg = e[1]; break }
    }
    const loc = lines.slice(i, i + 40).join('\n').match(/location: '([^']+?):\d+:\d+'/)
    cur = { name, msg, file: loc ? loc[1] : '' }
    if (!name.endsWith('.test.mjs')) fails.push(cur)
  }
}
const byOwner = {}
for (const f of fails) {
  const rel = f.file ? 'checks/' + path.relative(path.join(dir, 'checks'), f.file) : ''
  const owner = owners[rel] || 'qa'
  ;(byOwner[owner] = byOwner[owner] || []).push(f)
}
const bdir = path.join(dir, 'build/bounces')
fs.rmSync(bdir, { recursive: true, force: true })
fs.mkdirSync(bdir, { recursive: true })
const roundsPath = path.join(dir, 'build/rounds.json')
let rounds = readJSON(roundsPath, {})
// The contract changed (the Director edited spec/): restart the round count, because the "new session at round 3" rule applies to one and the same contract
const specHash = createHash('sha256').update(['spec/film.json', 'spec/shots.json'].map(f => { try { return fs.readFileSync(path.join(dir, f), 'utf8') } catch { return '' } }).join('\n')).digest('hex').slice(0, 12)
if (rounds._spec !== specHash) {
  const { _history = [], _spec, ...prev } = rounds
  if (Object.keys(prev).length) _history.push({ spec: _spec || null, rounds: prev })
  rounds = { _spec: specHash, _history }
}
for (const [owner, list] of Object.entries(byOwner)) {
  rounds[owner] = (rounds[owner] || 0) + 1
  let md = `# Send-back note: ${owner} (round ${rounds[owner]})\n\nEvery item below comes from a check generated from the shot contract. Fix them one by one and re-run build; do not edit checks/ or spec/. If you think the contract itself is wrong, file a spec change request to the Director.\n\n`
  for (const f of list) {
    md += `## ✗ ${f.name}\n\n- Check result: ${f.msg}\n`
    const sid = (f.name.match(/^(S\d+)/) || [])[1]
    if (sid && shots[sid]) md += `- Contract text: \n\n\`\`\`json\n${JSON.stringify(shots[sid], null, 1)}\n\`\`\`\n`
    md += '\n'
  }
  fs.writeFileSync(path.join(bdir, `${owner}.md`), md)
}
fs.writeFileSync(roundsPath, JSON.stringify(rounds, null, 1))
const total = (tap.match(/^# tests (\d+)/m) || [])[1], pass = (tap.match(/^# pass (\d+)/m) || [])[1]
console.log(`checks ${pass}/${total} passed; sent back ${fails.length} item(s): ${Object.entries(byOwner).map(([o, l]) => `${o} ${l.length}`).join(', ') || 'none'}`)
process.exit(fails.length ? 3 : 0)
