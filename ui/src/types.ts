/**
 * The board contract: what `GET /api/apps/video-builder-team/board?run=<id>` returns. The backend (backend/team/board.py)
 * builds exactly this; the page renders only this. Times are epoch seconds. Keep both sides in step. The app serves the
 * Video Builder team only: a run's phases and experts are its team file's.
 */

// gating: a person's gate waits; branched: a gate's branch question got several picks, the run split into branch runs
// (RunDetail.branches) and ended there: it is not signed off itself, each branch is
export type RunStatus = 'starting' | 'running' | 'fixing' | 'reviewing' | 'gating' | 'done' | 'failed' | 'stopped' | 'branched'

export type LaneStatus =
  | 'waiting' // dependencies not done yet
  | 'queued' // its session is opened, Kiro Crew has not started the turn yet (agent.queued_reason); a tool role: waiting its turn, the app runs one tool command at a time across all runs
  | 'running'
  | 'stalled' // KiroCrew flags it stalled
  | 'awaiting_approval' // a tool call waits for the person
  | 'done' // the agent finished, not merged yet
  | 'merged' // its branch is merged into the run branch
  | 'fixing' // sent back with failing tests, a fix attempt is running
  | 'failed'
  | 'skipped' // the ownership file gave it nothing: this project does not need it
  | 'expanded' // a fan-out template (team file `fan_out`) became its instances (Lane.instances); done once they all are

export type Board = {
  at: number
  runs: RunCard[] // newest first
  run: RunDetail | null // the selected run (?run=), else the newest active one, else the newest
}

export type RunCard = {
  id: string
  title: string
  status: RunStatus
  started_at: number
  ended_at: number | null
  roles_done: number
  roles_total: number
  tests: { passed: number; failed: number; total: number }
  imported?: boolean // recorded on another Mac and imported here (POST /runs/import): look and replay only
  parent?: string | null // a branch run: the id of the run it split off from at a gate (null: not a branch)
  branch?: string | null // a branch run: its label ('A Referee seat'), null when it is not one
}

export type RunDetail = {
  id: string
  title: string // first line of the requirement
  status: RunStatus
  repo: string // the run's repository
  folder: string // the run branch checked out on this Mac: the whole project as merged so far
  base: string // the requirement commit every role branched from (short sha)
  branch: string // the run branch roles are merged into
  started_at: number
  ended_at: number | null
  wall_s: number // real elapsed time
  wait_s: number // …of which the run sat at a person's gate (nobody was working)
  kpi: string // 'film': the Final film card replaces the Checks card
  film: FilmMetrics | null // docs/metrics.json, written when the film is delivered
  cost: CostView | null // what the run cost against making it the traditional way (knowledge/cost.json assumptions)
  serial_s: number // sum of every role's own working time: what one agent doing it all would roughly take
  credits: number | null // total for the run when KiroCrew reports it, else null
  roles: Lane[] // team order
  edges: [string, string][] // dependency: [upstream role, downstream role]
  tests: TestWall
  merges: Merge[] // oldest first (the conveyor)
  events: TeamEvent[] // latest 200, oldest first
  team: { name: string; orchestrator: string } // the team file's name; what orchestrates it (the deterministic engine)
  ownership: Ownership | null // who writes where, once the ownership file is read
  review_rounds: number // times a Needs changes review sent work back
  gate_notes: Record<string, string> // what a person said when approving a gate, by role
  gate_discuss: boolean // the team offers Discuss at its gates
  standards: Standard[] // Standards matched: the company standards and data the requirement touches, by keywords
  roster?: RosterPerson[] | null // the company's whole team this run drew from, as it was when the run began (null: none)
  imported?: { from: string; exported_at?: number } | null // Imported: recorded on another Mac; its code and sessions stayed there
  knowledge: { source: KnowledgeSource | null; hits: KnowledgeHit[] } // the team's knowledge source and what roles looked up
  crew_members: string[] | null // the team's members on Kiro Crew's Agents page now (its workspace's), null while not read yet
  signoff: SignOff | null // Signed off: the person who took responsibility for the finished film, once they did
  requirement: string // the requirement as the person wrote it
  plan_skip: Record<string, string> // the optional members the planner's division-of-work proposal leaves out this run, with why (applied once a person approves)
  overruled: { role: string; note: string; review: string } | null // a person approved a gate over a review that still said Needs changes, and why
  sign_block: string // why this run cannot be signed off ('' when it can: it finished)
  phases: Phase[] // the team file's phases, in order: the team graph's bands
  experts: Expert[] // the members this team uses, in role order, once each
  media: MediaItem[] // finished videos and stills in the run branch's working directory, [] when there are none
  parent?: BranchRef | null // a branch run: the run it split off from, and which pick it is (null: not a branch)
  branches?: BranchRef[] // a run that split at a gate (status 'branched'): its branch runs, in the order of the picks
}

/** A branch run as its family knows it: its id, its label ('A Referee seat') and the option it took ('A'). */
export type BranchRef = { id: string; label: string; option: string }

/** `GET /runs/<id>/branches` (id: the parent or any of its branches): the family side by side. A run without branches
 * answers with itself as `parent` and no branches. */
export type BranchList = {
  parent: { id: string; title: string; status: RunStatus }
  branches: BranchRun[]
}

export type BranchRun = {
  id: string
  label: string
  option: string
  title: string // '<parent title> · Branch <label>'
  status: RunStatus
  wall_s: number // since it split off
  credits: number | null // its own rounds only (what it inherited is counted on the parent)
  gate: { role: string; label: string; state: 'pending' | 'discussing' } | null // the person's gate it waits at now
  media: MediaItem[] // as RunDetail.media
  signoff: SignOff | null
  delivery: string | null // its film: the newest renders/*.mp4 of stage Final film, null before there is one
}

/** `POST /runs/<id>/gate`'s answer. branches: the gate's branch question got two picks or more and the run split (status
 * 'branched'); error: some branch runs could not be made yet (the app tries again). */
export type GateResult = { ok: boolean; run: string; role: string; decision: GateDecision; status: RunStatus; branches?: BranchRef[]; error?: string }

/** A phase of the team's flow (team file `phases`): roles name it by `key`; `gates` are the person's gates in it (by gate_label), in order. */
export type Phase = { key: string; n: string; title: string; en: string; gates: string[] }

/** A member the team uses (its roles' `member`) and the name the board shows for it (Director, Motion Designer). */
export type Expert = { key: string; name: string }

/** A video (renders/*.mp4) or a still (docs/sheets/*, build/sheet/contact.jpg, build/frames/*.png) in the run branch's working
 * directory; its bytes come from `GET /runs/<id>/media?path=<path>`. */
/** `role`: null for the run branch's files; a role's key for a picture still in that role's own worktree (not merged yet). */
export type MediaItem = { path: string; kind: 'video' | 'image'; bytes: number; mtime: number; label: string; stage: MediaStage; role: string | null }

/** Which part of the work a picture is from (backend board.media_stage): the pictures strip shows them in this order. */
export type MediaStage = 'Directions' | 'World' | 'Storyboard' | 'Key frames' | 'Animatic' | 'Review' | 'Final film' | 'Contact sheet' | 'Still frames'

/** A film the team made before (GET /samples, from Video-DLC's knowledge/samples.json): the Sample films cards. Its poster, stills and
 * cut come from `GET /samples/<id>/media?what=poster|still|video&i=`. */
export type Sample = {
  id: string; n: number; date: string; title: string; line: string; form: string; form_name: string; group: string
  world: string; engine: string; duration_s: number; status: string; angle: string; hook: string; payoff: string
  bytes: number; stills: number; poster: boolean
}
export type SampleList = { samples: Sample[]; error: string }



/** A person's signature on a finished run: what the machine checks said when they signed. */
export type SignOff = { by: string; note: string; at: number; tests: string }

/** One company standard (or knowledge-base data set) a requirement touches, and why. */
export type Standard = {
  id: string // 'RULE' | 'PII' | 'DATA-EMP' ...
  title: string // Annual party raffle rules
  kind: 'standard' | 'data'
  owner: string // who sets it: Human Resources
  doc: string // its document in the knowledge source
  rules: string[] // RULE-1 ...
  why: string // matched "raffle"
}

/** A knowledge source of Kiro Crew ("Knowledge base → Sources"). */
export type KnowledgeSource = {
  name: string
  present: boolean | null // null: not read yet
  items: number | null
  status: string // Crew's sync state
  files_total: number | null
  files_done: number | null
  path: string
}

/** A role looking something up: a knowledge-base lookup call (kind search) or a read of a knowledge-base data file (kind data). */
export type KnowledgeHit = { role: string; at: number; kind: 'search' | 'data'; text: string }

export type Ownership = { roles?: Record<string, string[]>; test_areas?: Record<string, string>; error?: string }

export type Lane = {
  key: string // 'pm' | 'architect' | ...
  title: string // Product Manager ...
  emoji: string
  model: string
  status: LaneStatus
  depends_on: string[]
  writable: string[]
  attempt: number // 1, then +1 per fix round
  agent: AgentLive | null // the current (or last) KiroCrew sub-agent of this role
  worktree: string | null
  branch: string | null
  files: FileChange[] // vs the run base, biggest first, at most 12
  lines: { added: number; removed: number }
  commits: { sha: string; subject: string; at: number }[] // newest last, at most 8
  violations: string[] // paths it changed outside its writable globs
  owns_tests: string[] // test case ids attributed to this role
  started_at: number | null
  done_at: number | null
  active_s: number // its own working time so far
  credits: number | null // all finished attempts of this role
  summary: string | null // the agent's `DONE: ...` line
  phase: string // its phase: a key of RunDetail.phases ('prep', 'development' …), '' when the team has none
  stage: string // e.g. '2.1 Reverse engineering'
  mission: string // one line: what it is for
  aidlc_agent: string // the agent definition it stands on (the team file's key; the video team names its member, vdlc-director)
  gate: 'pending' | 'discussing' | 'approved' | null // a person's gate after this role (null: none, or not reached; discussing: it is answering the person's Discuss)
  gate_label: string // what the person approves, e.g. 'Scope'
  gate_preset: string // the team file's preset note for approving that gate (Fill in the preset comment), '' when none
  gate_tip: string // the team file's "What to check" line for that gate, '' when none
  gate_revise_preset: string // …and for sending it back (a review gate: says whom, Send back: Front-end developer #2)
  gate_revise_risk: { what: string; amount: number | null } | null // …and the risk that send-back keeps from going live
  kinds: string[] // every attempt's kind (AttemptKind), oldest first; a tool role's are all 'tool' and its agent is null
  session: string | null // the Kiro Crew chat session it works in, null before it opened
  deployed: { url: string; at: number } | null // Deploy: where the app started the service a deploy role configured
  icon: string // which drawing stands for it ('frontend', 'tester' ...): the team file's, else its key
  assignment: string // what the orchestrator assigned this member in this run (the team plan), e.g. 'raffle API and draw records'
  doing: string // what it is on right now: the assignment, or what it was sent back for ('fix RULE-2', 'resolve the merge conflict')
  member: string // the Kiro Crew member it is (Agents page), '' when the team does not name one
  member_kind: string | null // how its session was booted: 'member' | 'template' | 'default'; null before one opened
  optional: boolean // a post that may sit a run out: its member not on Crew's Agents page (not added), or the approved plan leaves it out
  overrule: boolean // its gate waits for a person over a review that still says Needs changes with its rounds used up
  awaiting_member: string | null // ready to start, but its Crew member is not on the Agents page: held until a person adds it
  delivery_gate: boolean // (the backend's; the board shows nothing for it)
  questions: GateQuestion[] // Decisions needed: what the role asks the person to decide at its gate, answered one by one
  answers: GateAnswer[] // what the person decided, once they approved its gate
  talk: TalkLine[] // Discuss at its gate: the person's words and the role's answers, oldest first
  can_discuss: boolean // its gate offers Discuss (the team allows it, and its rounds are not used up)
  template?: string | null // a fan-out instance: the key of the template it was made from (null: not an instance)
  instances?: string[] // a fan-out template: its instances' keys, in order, once it expanded ([] otherwise)
  inherited?: boolean // a branch run: done before the run split (its rounds, credits and time are the parent's)
}

/** A question a gated role puts to the person (its questions file): options A/B…, its recommendation and why. multi: the person
 * may pick several (answers `{id: ["A", "C"]}`); branch (multi only, one per gate): two picks or more split the run into one
 * branch run per pick; an option's label names its branch ('' when none), its form goes into that branch's project.json. */
export type GateQuestion = {
  id: string
  q: string
  options: GateOption[]
  recommend: string
  why: string
  multi?: boolean
  branch?: boolean
}
export type GateOption = { key: string; text: string; label?: string; form?: string; sample?: string }

/** GET /styles: the style cards (each shows a sample film) and the choices of the production settings form. */
/** The Cost card: spend in dollars (credits x price) against a traditional production of the same length; all from assumptions. */
export type CostView = {
  credits: number | null; currency: string; price: number | null; spend: number | null; minutes: number | null; minutes_basis: string
  traditional: number | null; saved: number | null; saved_pct: number | null; traditional_workdays: number | null
  machine_s: number; wait_s: number; assumed: boolean; note: string
}

/** docs/metrics.json: what a film is measured by (spec, cited facts, what no one has heard yet). */
export type FilmMetrics = {
  at: string
  film: { duration_s: number; cap_s: number | null; over_cap: boolean; lufs: number | null; true_peak: number | null; loudness_ok: boolean; peak_ok: boolean
    size: number[]; aspect: string; scenes: number; narration: boolean; voice: string | null; style: string | null }
  facts: { total: number; usable: number; cited: string[]; cited_n: number; lines_with_facts: number; lines: number; no_source: string[]; banned: string[]; unknown: string[]; ok: boolean }
  unheard: string[]
}
export type StyleCard = { id: string; name: string; feel: string; pace: string; look: string; sound: string; sample: string; world: string; poster?: boolean; video?: boolean }
/** A narration service: what it costs the person in data (egress), what it needs, and its voices. The first one is the default. */
export type VoiceProvider = { id: string; name: string; egress: string; needs: string; default_speaker: string; voices: Array<{ speaker: string; name: string; for?: string }> }
export type StyleList = { styles: StyleCard[]; voices: Array<{ speaker: string; name: string; for: string }>; aspects: string[]; purposes: Array<{ id: string; name: string }>; providers: VoiceProvider[]; error: string }
export type ProductionSettings = { purpose?: string; style?: string; aspect?: string; duration_cap_s?: number; narration?: boolean; voice_provider?: string; speaker?: string; ai_visuals?: boolean }

/** The person's answer: an option's key, or 'other' with their own words (text); differs: not what the role recommended.
 * choices: every key picked (a multi question's several, in the options' order; choice is them joined with a separator). */
export type GateAnswer = { id: string; choice: string; option: string; text: string; differs: boolean; choices?: string[] }

/** One turn of a Discuss at a gate: the person ('person') or the role ('agent'); changed: it changed its documents in that turn. */
export type TalkLine = { who: 'person' | 'agent'; text: string; at: number; changed: boolean | null }

/** What a person does at a gate: Approve, Discuss (it answers; the gate stays), or Send back. */
export type GateDecision = 'approve' | 'discuss' | 'revise'

export type AgentLive = {
  id: string
  turns: number
  tool_count: number
  last_tool: string // e.g. "Running: node --test tests/" / "Editing backend/server.js"
  last_activity: number | null
  started: number
  elapsed_s: number
  queued_reason: string | null
  error: string | null
  recent_tools: ToolCall[] // newest last, at most 8: from KiroCrew's live tool-call log
  text_tail: string | null // the last ~300 characters the agent wrote (its live output), or null
  credits: number | null // known once this attempt has finished
}

export type ToolCall = { at: number; tool: string; kind: string | null; detail: string | null }

export type FileChange = { path: string; added: number; removed: number; status: 'A' | 'M' | 'D' }

export type TestCase = {
  id: string // stable: file + name
  ac: string | null // 'AC-3' parsed from the test name, if any
  name: string
  file: string
  status: 'pass' | 'fail' | 'skip'
  owner: string | null // the role that must make it pass (team.json test_owners)
  ms: number | null
  message: string | null // first line of the failure
}

export type TestWall = {
  at: number | null // when the run branch was last tested, null if never
  command: string
  cases: TestCase[]
  passed: number
  failed: number
  total: number
  history: { at: number; passed: number; failed: number }[] // one point per test run
}

export type Merge = {
  role: string
  sha: string
  at: number
  status: 'merged' | 'conflict'
  files: number
  note: string | null // conflict paths, or null
}

export type TeamEventKind =
  | 'run' // run started / finished / stopped
  | 'handoff' // an upstream role's output unblocked a downstream role (from -> to)
  | 'spawned' // a role's agent was started
  | 'tool' // a role's agent made a tool call (last_tool changed)
  | 'committed'
  | 'merged' // role branch merged into the run branch (from role -> to 'run')
  | 'conflict'
  | 'tests' // the run branch was tested: text says 7/12
  | 'bounce' // failing tests sent back to their owner (from 'tests' -> to role)
  | 'violation' // a role changed files outside its area
  | 'done' // a role's agent finished
  | 'failed'
  | 'review'
  | 'ownership' // the orchestrator read who writes where
  | 'skipped' // a role this project does not need
  | 'gate' // a role's output waits for a person (from role -> to 'person')
  | 'approved' // the person approved it (from 'person' -> to role)
  | 'deployed' // Deploy: the app started the deploy role's service on this Mac and it answered
  | 'standards' // Standards matched: the company standards and data the requirement touches
  | 'signoff' // Signed off: a person signed for the release
  | 'plan' // Division of work: the gated role proposed who does what; it holds once a person approves the gate
  | 'member' // a required role is held for its Crew member (and starts once a person adds it)
  | 'talk' // Discuss at a gate: the person said something (person -> role), or the role answered (role -> person)
  | 'warn' // Orchestrator reminder: a role near its budget was told to wrap up, a finished role's merge waits for a tool, or a tool waits its turn
  | 'fanout' // Fan-out: a template role became one role per item of its list (data.instances)

export type TeamEvent = {
  seq: number // increasing per run
  at: number
  kind: TeamEventKind
  role: string | null
  text: string // one line, Chinese, ready to show
  from: string | null // for particles: a role key, 'tests' or 'run'
  to: string | null
  data: EventData | null // structured facts behind the text; prefer these over parsing `text`
}

export type EventData = {
  carry?: string // handoff: what is handed over (acceptance criteria, interface contract …)
  cases?: string[] // bounce: the failing cases sent back (AC ids or test names)
  passed?: number // tests
  total?: number // tests
  paths?: string[] // conflict / violation: the files involved
  instances?: string[] // fanout: the roles the template became
  form?: string // plan: the form written into project.json
}

/**
 * The Outputs view: `GET /runs/<id>/roles/<role>` — what one role produced. Role `run` is the whole product (the run
 * branch against the requirement commit), with no attempts.
 */
export type RoleOutput = {
  run: string
  role: string // a role key, or 'run'
  title: string
  emoji: string
  status: string // the lane's status (LaneStatus); for 'run' the run's (RunStatus)
  branch: string | null // the branch holding its deliverable
  folder: string | null // where that is checked out on this Mac: its worktree; for 'run' the run branch's
  base: string | null // what it is compared against (short sha)
  head: string | null // the branch head (short sha)
  writable: string[]
  files: OutputFile[] // committed on its branch since it started, by path
  attempts: OutputAttempt[] // oldest first
  ended: boolean // the run has ended
}

export type OutputFile = {
  path: string
  added: number
  removed: number
  status: 'A' | 'M' | 'D'
  output: boolean // one of the outputs team.json promises for this role
  owner: string | null // the role whose area it is in
}

export type OutputAttempt = {
  n: number
  kind: AttemptKind
  label: string // 'fix AC-19' …, '' for the first one; a tool's: what it does ('render the animatic')
  agent: string | null
  started: number | null
  ended: number | null
  credits: number | null
  error: string | null
  summary: string | null // its DONE line
  reply: string | null // its whole last reply (markdown)
  task: string // what the app told it (a tool: the command it ran)
  calls: ToolCall[] // every tool call, oldest first
  live: boolean // still working
}

/**
 * What one round of a role was: work (its first, or a retry), fix (failing checks, or the tool after it did not run
 * through), conflict (its merge), review (a Needs changes review sent it back), revise (a person or the ownership check did),
 * discuss (a Discuss at its gate), tool (a tool role: the app ran its command in the run's worktree; no agent).
 */
export type AttemptKind = 'work' | 'fix' | 'conflict' | 'review' | 'revise' | 'discuss' | 'tool'

/** `GET /runs/<id>/roles/<role>/file?path=&view=content|diff` */
export type FileView = {
  path: string
  view: 'content' | 'diff'
  lang: string // 'markdown', 'javascript' … or 'diff'
  binary: boolean
  size: number
  truncated: boolean // only the first 300 KB are sent
  text: string
}

/** `GET|POST /runs/<id>/site`, `POST /runs/<id>/site/stop`: the finished product on a local port. */
export type SiteStatus = {
  run: string
  state: 'off' | 'running' | 'failed'
  url: string | null
  port: number | null
  entry: string | null
  started_at: number | null
  expires_at: number | null // it stops by itself then
  error: string | null
  log: string[] // the server's last output lines
}

/** POST /route: team preview — the team the orchestrator picks for a requirement by keywords, and why (no run started). */
export type RouteRole = {
  key: string
  title: string // the team member: Front-end developer #1
  phase: string
  stage: string
  aidlc_agent: string
  member: string // the Kiro Crew member it boots ('' when the team names none)
  icon: string
  assignment: string // what the orchestrator will assign it
  gate: boolean
  optional?: boolean // sits the run out when its member is not on Crew's Agents page when the run is handed over
  fan_out?: boolean // a template: at run time it becomes one role per item of a list an upstream role writes (title without the placeholder)
  on_crew?: boolean | null // is the member on Crew's Agents page now (null: not read; absent: no member named)
}

/** One post on the company's team (team/roster-*.json): who could take part in a run. */
export interface RosterPerson {
  key: string
  title: string
  member: string
  icon: string
}

export type RouteTeam = {
  file: string
  name: string
  scope: string // the team file's scope ('video')
  keywords: string[]
  priority: number
  fallback: boolean
  official_stages: number | null // how many stages the official scope runs
  needs_source: boolean
  starter: string | null
  source: string | null // the customer repository the team works on by default (no directory to type in)
  roles: RouteRole[]
  agents: string[] // the agent definitions its roles stand on
  stages: string[] // the official stages its roles cover that its scope has, e.g. '2.8 Interface agreement'
  extra_stages: string[] // stages it adds beyond its official scope (the shop adds 4.1 / 4.3 deployment to mvp)
  extra_note: string // why
  people?: RosterPerson[] | null
}

export type RoutePick = {
  team: RouteTeam | null
  matched: string[]
  why: string
  others: { file: string; name: string; scope: string; matched: string[] }[]
  roster: string[] // the agent definitions the teams use
  teams: { file: string; name: string; scope: string; keywords: string[] }[]
  crew?: { members: string[] | null; error: string } // what Kiro Crew has (Agents page), as the app last read it
  standards?: Standard[] // Standards matched for this requirement, with the picked team
  knowledge?: KnowledgeSource | null // the picked team's knowledge source
}

// ---------------------------------------------------------------------------------------------
// Asset library (backend/team/library.py): read from the repository the team file names (starter_vars.VDLC_REPO)
// ---------------------------------------------------------------------------------------------

/** An asset's state in assets/manifest.json: draft (not looked at yet), accepted (a person took it), deprecated (sent back or deprecated). */
export type AssetStatus = 'draft' | 'accepted' | 'deprecated'

/** One entry of the asset library as `GET /library/assets` lists it (no file path: its bytes come from
 * `/library/assets/<id>/file`, its thumbnail, a 320 px JPEG or an audio waveform PNG, from `/thumb`). */
export type LibraryAsset = {
  id: string
  type: string // character | background | logo | icon | music | sfx …
  status: AssetStatus | string
  worlds: string[]
  license: string | null
  license_url: string | null
  attribution: string | null
  note: string
  review: { by: string | null; at: string | number | null; note: string } | null // the last person's decision
  checks: { ok: boolean; n: number; failed: { key: string; msg: string }[] } | null // tools/assets.py check; null: not checked
  has_file: boolean
  kind: 'image' | 'audio' | 'video' | 'other'
  thumb: boolean // a thumbnail can be had (an image other than SVG, or a sound)
  ext: string
  size: unknown
  tags: Record<string, unknown>
  concept: string[]
  source: string
}

/** `GET /library/assets?type=&status=&world=&q=&offset=&limit=`. counts: by type and status within world and q (not
 * narrowed by type or status); worlds: every world in the library with its count. */
export type LibraryAssets = {
  total: number
  offset: number
  limit: number
  items: LibraryAsset[]
  counts: Record<string, Record<string, number>>
  worlds: Record<string, number>
  statuses: string[]
  updated: string | null
}

/** `POST /library/assets/review {ids, decision, note, by}`: a person's decision, written back by the repository's
 * tools/assets.py. reject and deprecate need a note (400 note_required). */
export type AssetDecision = 'accept' | 'reject' | 'deprecate'
export type ReviewResult = { decision: AssetDecision; status: string; by: string; note: string; items: LibraryAsset[]; output: string }

/** A HyperFrames component (kit/hf/README.md, section 2): the cells as written there (markdown backticks kept); card:
 * its recipe card's path, null when there is none; preview: a still from the component sample can be had
 * (`/library/components/<name>/preview`), taken at preview_at seconds. */
export type LibraryComponent = {
  name: string; what: string; params: string; forms: string; source: string; sample: string
  card: string | null; preview: boolean; preview_at: number | null; preview_mark: string | null; preview_scene: string | null
}
export type ComponentCard = { name: string; card: string; title: string; text: string }

/** `GET /library/forms` (tools/capabilities.py --json): can each film form be made with what the library has. */
export type FormNeed = { need: string; name: string; state: string; source: string } // state: have | module | none
export type FormRow = {
  form: string; name: string; group: string
  level: string // Verified | Can do | Needs parts
  status: string; samples: string; cards: number; components: string[]; needs: FormNeed[]; missing: string[]
}
export type FormsCapabilities = { at: string; rows: FormRow[]; generic_components: string[]; sources: Record<string, { state: string; note: string }> }

/** `GET /library/stats` (tools/runstats.py --json): what each node took in the runs so far, per team version. */
export type Stat = { n: number; median: number; mean: number; max?: number }
export type StatsRole = {
  key: string; title: string; node: 'agent' | 'tool' | string; gate: string | null; runs: number; skipped: number
  attempt_min: Stat | null; lane_min: Stat | null; lane_credits: Stat | null; attempts_per_lane: Stat | null
  bounce_rate: number | null; success_rate: number | null; settled: number; credits_missing: number; kinds: Record<string, number>
}
export type StatsVersion = {
  label: string; nodes: number; runs: number; run_ids: string[]
  summary: Partial<Record<'g0_wall_min' | 'g0_credits' | 'wall_min' | 'team_min' | 'credits', Stat | null>>
  roles: StatsRole[]
}
export type RunStats = { generated_at: string; latest: string; runs: unknown[]; versions: Record<string, StatsVersion> }

/** GET /library/preferences: the cards of knowledge/preferences/ (tools/prefs.py list --json). */
export type PrefCard = { id: string; status: 'Trial' | 'Stable'; title: string; text: string; source: string; confirmed: number; file: string }
export type PrefLibrary = { cards: PrefCard[]; purposes: Record<string, string>; dir: string }
