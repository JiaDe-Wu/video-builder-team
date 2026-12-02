# Architecture

This document is for a developer who wants to understand, run and change the Video Builder team app. It describes what the code does today. Where a statement depends on a file, the file is named so you can check it.

## What it is

Video Builder team is a Kiro Crew app. You give it one written requirement, and a team of agents, each running as a Kiro Crew chat session in its own git worktree and branch, produces a 1-5 minute explainer video. The app is a deterministic sequencer: it starts agents when their dependencies are merged, merges their work, runs tool commands (voiceover, render, contact sheets), sends failed work back to the role that owns it, and stops at human gates until a person decides. The backend is Python and talks to Kiro Crew only through its HTTP API; the page is a React board that polls the backend every 2 seconds.

## How a run works

The default team is `team/team-story.json` (the story-first flow, 14 nodes, four human gates). `team/team-video.json` is an older 27-node flow, still in the repo, that is not routable by keywords and runs only when named (see [The team files](#the-team-files)).

The sequencer is `backend/team/team.py` (`TeamRun`), driven by `backend/team/service.py` (`Service`). All run state is in one JSON file per run, so a restart carries on where it was.

| Step | What happens | Where |
|---|---|---|
| 1. Create | `POST /runs` with a requirement (at most 8000 characters), optional model, attachments and production settings. Attachments are saved under `<data dir>/uploads/<run id>/` and their paths appended to the requirement; settings are appended as a `[Production settings]{json}` paragraph. Only one run may be active at a time; a run waiting at a human gate does not count as active. | `handlers.create_run`, `service.Service.create_run`, `uploads.py`, `settings.py` |
| 2. Repository | A new git repository is made from the film project template `starters/video`. The requirement is written into the README's "Requirement" section. Placeholders in the template (`VDLC_KIT`, `VDLC_ASSETS`, `VDLC_PROJECT`, `VDLC_TITLE`, `VDLC_REPO`) are replaced with the team file's `starter_vars`. The run branch `team/<run>/run` is checked out as the integration worktree `wt/_run`. Big untracked folders (`build/`, `renders/`, `assets/mix.wav`) live in a per-run `shared/` folder and are symlinked into every worktree. | `TeamRun._setup`, `gitwork.create_repo`, `gitwork.fill_vars`, `gitwork.link_shared` |
| 3. The tick | A background loop beats every 2.0 seconds (`TICK_S`). Each beat polls the role sessions, re-reads Crew's members and knowledge sources at most every 5.0 seconds, and ticks every active run. A tick walks the roles in team order and moves each one a step. After 30 failing ticks in a row (`ERRORS_TO_FAIL`) the run fails. | `Service.pulse`, `TeamRun.tick`, `TeamRun._advance`, `TeamRun._step` |
| 4. Start a role | A role starts when every dependency is settled: merged, and approved if that dependency has a human gate (a read-only reviewer counts when it finished and let the work through). A writing role gets a worktree `wt/<role>` and branch `team/<run>/<role>` from the run branch head. A read-only role gets a snapshot of the run branch. If the role names a Crew member that is not on the workspace's Agents page, the role waits and says so. | `TeamRun._ready`, `_settled`, `_member_missing`, `_start` |
| 5. Dispatch | The task is the team's task template (`task_template-story.md`, frontmatter removed) filled with role, stage, branch, writable paths, upstream outputs and the node's `brief`, plus the person's notes and decisions from earlier gates. The first line is a tag `[video-builder-team run=… role=… branch=… worktree=…]` that lets the app find a session again after a restart. A new Crew session is opened in the role's worktree, trusted (this is what `sessionApproval` is for) and sent the task. Fix, conflict and review rounds continue the role's own session; if that fails a fresh session gets a summary of the earlier rounds. | `TeamRun._work_task`, `_dispatch`, `_launch`, `sessions.SessionManager` |
| 6. Watch | While a session runs, the app records tool calls, commits and file changes, flags writes outside the role's `writable` globs as violations, and enforces the node budget: at 80% of its minutes or tool calls the agent is told to wrap up, at 120% it is stopped and the node waits for a person. Time spent queued in Crew does not count. | `TeamRun._refresh`, `_over_budget`, `_stats`, `_violations` |
| 7. Finish and merge | A turn counts as finished when the reply has a `DONE:` line. For a writing role the app commits leftover files inside its `writable` globs and merges its branch into the run branch with `merge --no-ff`. A merge conflict goes back to the role (up to the fix-round limit). If the node has a human gate, the gate opens after the merge. | `TeamRun._finish`, `_integrate`, `gitwork.merge`, `gitwork.commit_leftovers` |
| 8. Tool nodes | A node with a `tool` is a shell command, not an agent. It runs in the integration worktree through a login shell, one tool at a time across all runs, with output in `build/tools/<key>-<n>.log`. Exit code 0 means the app commits what changed inside the node's `writable` globs; anything else sends the failure to the roles in `bounce_to`, who fix it and then the tool runs again. Tool jobs live in memory only: after a restart the command runs again from the start. | `TeamRun._start_tool`, `_poll_tool`, `_tool_done`, `toolrun.py` |
| 9. Checks | Only when the team file has `test_command` (the full flow): the app runs `node --test` on each test file under `test_dir` itself, parses TAP, and sends failing cases to the role that owns the file (`test_owners`). The story flow has no `test_command`, so it runs no app-side checks. | `TeamRun._test_and_bounce`, `checks.run_tests` |
| 10. Review | A read-only role's reply is its verdict (see [Send-back protocol](#the-send-back-protocol)). The app saves the reply at the role's `review_doc` path in the run branch. | `TeamRun._review_done`, `_record_review` |
| 11. Gates | A role with `"gate": "human"` stops the run's progress past it until a person approves. Details below. | `TeamRun._open_gate`, `TeamRun.gate` |
| 12. End and sign-off | When nothing can move, `_settle` ends the run as `done` or `failed`. A finished run can be signed off by a person; the signature merges the run branch into `main` of the run repository. A run that failed, was stopped or was split into branches cannot be signed. | `TeamRun._settle`, `Service.signoff`, `TeamRun.sign_block` |

Run status values: `starting`, `running`, `fixing`, `reviewing`, `gating`, `done`, `failed`, `stopped`, `branched`. Role (lane) status values: `waiting`, `queued`, `running`, `stalled`, `awaiting_approval`, `done`, `merged`, `fixing`, `failed`, `skipped`, `expanded` (`ui/src/types.ts`).

### Where things live on disk

| What | Where |
|---|---|
| Run repository, worktrees, shared files | `~/workplace/video-builder-team/runs/<run>/` with `repo/`, `wt/_run/`, `wt/<role>/` and `shared/` (`constants.WORK_ROOT`). Kiro Crew only lets a sub-agent work under a `workspace(s)` or `workplace(s)` folder, which is why it is not under the app data dir. |
| Run state and event log | `<app data dir>/runs/<run>/run.json` (replaced atomically) and `events.jsonl` (appended) (`store.py`). The board shows the last 200 events (`EVENTS_KEPT`). |
| Role sessions | `<app data dir>/sessions.json` (`sessions.py`) |
| Uploaded materials | `<app data dir>/uploads/<run>/` |

## The team files

A team file is JSON under `team/`. `team/team-story.json` is the default (`constants.TEAM_FILE`). `check_team` in `team.py` validates a team file when a run is created, and the engine refuses a file whose dependencies are out of order.

The roles are in the top-level `roles` array, in dependency order: a role may only depend on roles listed before it, so cycles cannot exist. In this document "node" and "role" mean the same thing.

### Top-level keys

| Key | What it does |
|---|---|
| `name`, `version`, `orchestrator`, `kpi` | Shown on the board (`kpi: "film"` makes the board show the Final film card). |
| `workspace` | Crew workspace the members live in (`video-dlc`). |
| `needs_source` | The team works on an existing project: a run starts only when the person gives that project's folder when starting it. A team file cannot name the folder. |
| `starter`, `starter_vars` | Template folder under the app, and the placeholder values filled in when the repository is made. `{run}`, `{repo}`, `{title}` and `{app_dir}` are substituted. |
| `shared_paths` | Big files kept in the run's `shared/` folder and symlinked into every worktree. |
| `knowledge` | `source` is the Crew knowledge source name, `data_dir` the folder behind it. |
| `task_template` | Name of the `.md` in `team/` used as the task text. |
| `decisions_file` | Where the person's gate decisions are written in the run branch (`docs/gates/decisions.md`). |
| `crew_noun`, `self_check` | Wording inside task text ("You are X in the …", "run … yourself"). |
| `member_names`, `phases` | The board's expert strip and phase columns. |
| `samples_file`, `styles_file` | The sample-film shelf and the style cards in the new-film form. |
| `defaults` | `model`, `max_fix_rounds`, `max_review_rounds`, `gate_discuss`, `max_discuss_rounds`, `budget {minutes, tools}`. A role's own `model` and `budget` override them. A role gets `1 + max_fix_rounds` attempts, plus one per manual retry. Story flow: model `claude-sonnet-5.5`, 2 fix rounds, 1 review round, 3 discuss rounds, budget 25 minutes / 100 tools. Full flow: 4 fix rounds, 2 review rounds, 5 discuss rounds, budget 30 minutes / 90 tools. |
| `keywords`, `priority`, `fallback`, `routable`, `scope` | Team picking by requirement keywords (`routing.py`, `POST /route`). `routable: false` means the team runs only when named. |
| `test_command`, `test_dir`, `test_owners`, `test_timeout_s` | App-side checks (full flow only). |
| `ownership`, `standards`, `delivery_defaults` | Inherited engine features. Neither shipped team uses a dynamic ownership file or deploys anything. |

### A node

| Key | Meaning |
|---|---|
| `key` | Lowercase letters, digits and `-`, at most 24 characters. |
| `title`, `stage`, `mission`, `icon`, `phase` | Board labels and grouping. |
| `member` / `aidlc_agent` | The Crew member the node runs as (`vdlc-<role>`). A node with `member` is an agent node. |
| `depends_on` | Keys of earlier nodes. |
| `writable` | Globs the role may change. Empty means read-only (a reviewer). `!path` excludes a path. |
| `outputs` | Files it hands downstream; also used to list inputs in downstream tasks. |
| `brief` | The task text specific to this node. |
| `budget`, `model` | Per-node override of the defaults. |
| `review_doc`, `review_doc_mode` | Read-only roles only: where the app saves the reply in the run branch; `append` adds a section instead of overwriting. |
| `gate`, `gate_label`, `questions` | A human gate (below). |
| `tool` | A command node (below). |
| `fan_out` | A template node that becomes several (below). |
| `optional` | The node may sit a run out when its member is not hired. |

### Gates and human decisions

`"gate": "human"` is the only gate type the engine accepts. After the node's work is merged (or its tool finished, or its reviewer answered) the lane's gate becomes `pending` and the board asks the person. `POST /runs/{rid}/gate` takes `decision` of `approve`, `revise` or `discuss`, a `note`, and `answers`.

- **approve**: roles after the node may now start. The note is kept and given to every later role as authoritative.
- **discuss**: the person asks the role a question in its original session (read-only roles answer without touching files, writing roles may change their documents). The gate stays open. Allowed only if `defaults.gate_discuss` is true and fewer than `max_discuss_rounds` questions were asked at that gate.
- **revise** (send back): at a writing role's gate, the role redoes its work with the person's note. At a read-only reviewer's gate, the note must name who gets it (`Send back: <role>`), otherwise the request is refused. At a tool node's gate, the note goes to the roles it names, else to the tool's `bounce_to`.

`questions` points to a JSON file the gated role writes in the run branch, `{"questions": [{id, q, options: [{key, text, label?, form?}], recommend, why, multi?, branch?}]}`. At most 10 questions and 4 options per question are read. The page shows them, the person picks an option (or writes another), and the picks are written to `decisions_file` in the run branch and added to later task texts. A missing or malformed file means no questions; the person writes the decision in the note.

A question with `multi: true` and `branch: true` is a branch question: picking two or more options ends the run as `branched`, and the app starts one new run per pick, cloned from the parent at that moment, each with its own sign-off. Picking exactly one option whose `form` is set writes it into `project.json`. In the story flow the `pitch` gate uses this to let the person pick one or several of three story directions.

### Tool nodes

```json
"tool": {"run": "python3 VDLC_REPO/tools/steps.py voice .", "timeout_s": 1800, "label": "Synthesize voiceover", "bounce_to": ["story"]}
```

`run` is the shell command (`starter_vars` names such as `VDLC_REPO` are replaced). `timeout_s` defaults to 600. `bounce_to` must be upstream nodes that write files. A tool node cannot have a `member`, must have `writable`, and cannot have a `budget`. The steps themselves are subcommands of `tools/steps.py` (`prep`, `script`, `voice`, `skeleton`, `cut`, `deliver`, `remember` in the story flow).

### Fan-out (branches of work inside one run)

A node with `fan_out` is a template that does no work itself. When its dependencies are merged, the app reads a JSON file from the run branch and replaces the template with one node per item, inserted right after it.

```json
"fan_out": {"from": "docs/scenes.json", "unique": "lane", "key": "scene-{item}", "min": 1, "max": 4}
```

- `from`: a repository-relative `.json` file.
- `list` (the array's key) or `unique` (distinct values of a field across the file's top-level array): exactly one of the two.
- `key`: must contain `{item}` or `{item.field}`. Placeholders are allowed only in `key`, `title`, `mission`, `brief`, `stage`, `writable`, `outputs`, `review_doc` and `owns_tests`.
- `min`, `max`: fewer or more items fail the template with a message; `retry` reads the file again. The default `max` is 8, the upper limit 24.
- `owns_tests`: a glob of check files the instance owns.

A fan-out template cannot be a tool node, have a gate, or use `writable_from` or `deploy`. In the story flow, `scene` fans out over the distinct `lane` values of `docs/scenes.json`, giving `scene-<lane>` nodes that run in parallel with `sound`.

### The send-back protocol

A read-only role (a reviewer) does not change files; its reply is the output. The app reads three things from the reply:

1. **`DONE:` line.** The role's last line that matches `DONE:` (also mid-line; a full-width colon is accepted) is its summary. The turn is not treated as finished without one.
2. **Verdict.** The summary `Ready to ship` or `Needs changes: <sentence>`. The only prefix the code tests is `Needs changes`; anything else counts as a pass. `Ready to ship` only changes the wording of the run's end message.
3. **`Send back:` lines.** A line that starts with `Send back:` (after an optional list marker or bold or backtick markup, colon or full-width colon), followed by role keys or titles, for example `Send back: Editor: F-1`. If there is no `Send back:` line, the app falls back to `Owner: <role>` mentions. Only writing roles that are not tools can be targets. Naming a fan-out template sends back every instance, unless the line also names some instances.

Flow after `Needs changes`:

- If the run's `review_rounds` is below `defaults.max_review_rounds` and the reply names at least one target that has a worktree, each target gets a `review` attempt in its own session, with the review text; the reviewer is set to waiting and runs again once the fixes are merged. `review_rounds` is one counter for the whole run, not per reviewer.
- If rounds are used up and the reviewer has a human gate, the gate opens with an "overrule" flag: the person may send it back once more, or approve with a written reason, which is recorded as an overrule on the sign-off sheet.
- If rounds are used up and there is no gate, the run ends as `failed`.

The `taste` node in the story flow is a read-only reviewer with a human gate. Its role file tells it to write a verdict that does not start with `Needs changes` and to give at most 5 fixes, so it never triggers an automatic send-back; the person reads the review, adds comments and approves, and the following `touch` node applies the fixes.

Writing roles use the same `DONE:` line as their summary. Their commit messages must start with `[<role key>]`.

## The board

`GET /api/apps/video-builder-team/board?run=<id>` returns the whole snapshot (`backend/team/board.py`, shape in `ui/src/types.ts`; keep the two in step). Without `run` it returns the newest active run, else the newest. The page (`ui/src/main.tsx`) polls it every 2000 ms (`POLL_MS` in `ui/src/board/format.ts`), never with two requests at once and not while the tab is hidden. Each snapshot is diffed against the previous one (`ui/src/board/diff.ts`); the diff drives the one-shot animations.

The board shows:

- The run list (one card per run) and the new-requirement form, with style cards, production settings, uploads and examples.
- The team graph by phase, with each node's state, who it waits for and how many rounds it took (`TeamGraph.tsx`, `Lanes.tsx`).
- The gate dialog: material, the questions, discuss, approve, send back (`Header.tsx` `GateDialog`).
- The film and still frames (`Media.tsx`), served from `GET /runs/{rid}/media`; the sample shelf (`Samples.tsx`); the material library window (`Library.tsx`).
- The test wall (`TestWall.tsx`, empty in the story flow), the merge conveyor, the event feed, the outputs drawer (each role's task, full reply, tool calls and files), replay of a finished run from its event log, branch cards and comparison, and the sign-off sheet.
- The Setup panel, shown only until setup is complete (`Setup.tsx`).

Endpoints, all under `/api/apps/video-builder-team` (`backend/team/handlers.py`). Everything except `/health` is guarded: it requires the dashboard owner's own session, because these routes start agents and spend credits.

| Method and path | Purpose |
|---|---|
| `GET /health` | Liveness; the only unguarded route. |
| `GET /board` | The board snapshot. |
| `GET /runs`, `POST /runs` | List run cards; create a run. The body may carry `team` (a `team-*.json` name, or `auto`), but the page never sends it. |
| `POST /route` | Which team the keywords pick, with the reasons. |
| `POST /runs/{rid}/stop`, `/retry`, `/gate`, `/signoff`, `/hide`, `/open` | Run actions. `retry` re-runs failed roles. `open` opens a run folder or the film in Finder or the default player. |
| `POST /runs/import` | Import a finished run recorded elsewhere, for viewing and replay only. |
| `POST /sessions/cleanup` | Delete the Crew sessions and folders the app opened, except those of active or signed-off runs. |
| `GET /runs/{rid}/events`, `/branches`, `/roles/{role}`, `/roles/{role}/file`, `/media`, `/poster` | Detail views and files. |
| `GET /setup/status`, `/setup/plan` | See [Install and Setup flow](#install-and-setup-flow). |
| `GET /styles`, `/samples`, `/samples/{sid}/media` | Style cards and sample films. |
| `GET /library/assets`, `/library/assets/{aid}/thumb`, `/library/assets/{aid}/file`, `POST /library/assets/review`, `GET /library/components`, `/library/components/{name}/card`, `/library/components/{name}/preview`, `/library/forms`, `/library/stats`, `/library/preferences` | The material library window (`library.py`). |

## Code map

| Path | What it is |
|---|---|
| `app.json` | Kiro Crew manifest: id `video-builder-team`, permissions, backend hooks, UI entry `dist/index.mjs`, the page `/apps/video-builder-team`, the list of role templates in `agents`. |
| `backend/routes.py`, `backend/hooks.py` | Entry points Kiro Crew loads (`register_routes`, `on_startup`, `on_shutdown`). Each carries the same bootstrap block that imports `backend/team/` under a private namespace. |
| `backend/team/service.py` | One `Service` per enable: owns all runs, the background loop, session manager, Crew refresh, create/stop/retry/gate/sign-off, branch runs, media. |
| `backend/team/team.py` | The sequencer: `TeamRun`, team file validation (`check_team`), task text, reviews, gates, fan-out, tool nodes, `DONE:` and `Send back:` parsing. About 2500 lines; most behaviour is here. |
| `backend/team/handlers.py`, `httpkit.py` | HTTP routes, input validation, the owner-only guard. |
| `backend/team/sessions.py`, `gateway.py` | A role's agent as a Kiro Crew chat session: open, send task, poll, continue, cancel. `gateway.py` is the loopback HTTP client to Kiro Crew's own API with an app token. |
| `backend/team/gitwork.py` | Async `git`: repository, worktrees, merge, leftovers, ownership of paths, placeholder fill, shared-folder symlinks. |
| `backend/team/toolrun.py`, `toollog.py` | Tool node jobs (one at a time, log files); short tool-call lines for the board. |
| `backend/team/checks.py` | Runs `node --test` per file and parses TAP into test-wall cases. |
| `backend/team/board.py` | Builds the board snapshot and lists media files. |
| `backend/team/outputs.py` | The outputs drawer: a role's task, reply, tool calls and files. |
| `backend/team/store.py` | `run.json` and `events.jsonl` on disk. |
| `backend/team/setup.py` | Machine checks and the plan for what to create in Kiro Crew. |
| `backend/team/branches.py` | Splitting a run at a branch question; adopting and listing branch runs. |
| `backend/team/routing.py` | Team picking by keywords. |
| `backend/team/settings.py`, `uploads.py` | Production settings and uploaded materials, appended to the requirement. |
| `backend/team/samples.py`, `library.py` | Sample films and the material library, read from `knowledge/` and `assets/`. |
| `backend/team/constants.py` | Names, paths (`WORK_ROOT`, `TEAM_FILE`), the tick interval, and how Node and git are found. Environment overrides: `VIDEO_TEAM_CONTENT_ROOT`, `VIDEO_TEAM_DEFAULT_TEAM`, `VIDEO_TEAM_TASK_TEMPLATE`, `VIDEO_TEAM_TARGET_TEMPLATE`, `KIROCREW_TEAM_NODE`, `KIROCREW_TEAM_GIT`. |
| `backend/team/site.py`, `standards.py`, `delivery.py` | Inherited from the orchestration engine this app was derived from (local site preview, company standards matching, delivery tags). No shipped team file turns them on and `site.py` has no route. |
| `team/` | `team-story.json` (default), `team-video.json` (full flow), and their task templates. |
| `roles/`, `agents/`, `scripts/build_agents.py` | Role definitions and the generated Kiro Crew templates (below). |
| `knowledge/` | The knowledge base the agents search, plus configuration read by the app (`styles.json`, `samples.json`, `cost.json`, `voice-default.json`). |
| `starters/video/` | The film project template each run starts from (HyperFrames project, `AGENTS.md`, `project.json`, `spec/`, `checks/`). |
| `kit/kit.js` | Canvas component library the scenes can use. |
| `tools/` | Python commands the tool nodes and agents call: `steps.py` (node steps), `gen.py` (image and video generation), `vsheet.py` (contact sheets), `prefs.py` (preference cards), `capabilities.py`, `assets.py`, `samples.py`, `runstats.py`, `new_project.sh`. |
| `checks/` | Node scripts for film checks and probes (`measure.mjs`, `sheet.mjs`, `preview.mjs`, `wave.mjs`, `spec2checks.mjs`, `bounce.mjs`, `lib.mjs`). |
| `assets/` | App icon, the asset register `manifest.json`, sound effects, previews. |
| `ui/src/` | The board (React and TypeScript): `main.tsx` page, `types.ts` contract, `board/` panels and logic, `nav.ts` URL handling, `kit.ts` and `AppBar.tsx` shared styling. |
| `ui/preview/` | A preview page that runs the board without Kiro Crew. |
| `ui/dist/` | Build output, git-ignored; `app.json` points the UI entry at `dist/index.mjs`. |
| `tests/` | Backend tests; `tests/fixtures/upstream/` holds the sample teams and templates the engine tests run on (set by `tests/conftest.py`); they are not this app's teams. |
| `scripts/` | `build_agents.py`, `dev-install.sh` (install a dev copy into a local Kiro Crew), `kcapi.sh` (call the local gateway as the owner), `probe-sessions.py`, `watch_run.sh` and `watch_run.py` (log a run's changes), `make_icon.py`, `make_style_posters.py`. |

## Roles and knowledge

### From role file to Kiro Crew template

```
roles/agents/vdlc-<role>.md          (14 roles used by the full flow, plus the researcher the story flow shares)
roles/story-agents/vdlc-<role>.md    (4 roles of the story flow: story-director, scene-maker, sound-designer, taste-critic)
roles/suffix-full.md / suffix-story.md   (text every role of that flow shares, appended to each prompt)
        |
        v   python3 scripts/build_agents.py
agents/vdlc-<role>-agent.json        (18 templates)  +  the "agents" list in app.json
```

Each role file has frontmatter (`name`, `display_name`, `description`) and a body. `build_agents.py` drops the version table under the title, appends the shared suffix, and writes a template named `<name>-agent` with the tools `@kirocrew-core`, `read`, `shell`, `write` and file and shell permissions. Run it after editing a role file, or run `python3 scripts/build_agents.py --check` to see whether `agents/` and `app.json` are out of date (exit code 1 if so). Do not edit `agents/*.json` or the `agents` list by hand.

Kiro Crew registers every file listed in `app.json` `agents` when the app is installed or enabled. A session boots from the template `vdlc-<role>-agent`. Kiro Crew refuses a member named like a template, hence the `-agent` suffix. If a team node says `member: "vdlc-scene-maker"`, `sessions._create` first asks for template `vdlc-scene-maker-agent`, then for a Crew member of that name, then falls back to Crew's default agent. A Crew member by itself carries no prompt, so the template has to exist for the role to behave as defined.

### Knowledge base

`knowledge/` is registered as a local-folder knowledge source named by the team file (`Video Builder knowledge base`). Agents search it with Crew's knowledge search. Layout:

| Path | Content |
|---|---|
| `forms/` | Form cards: how each kind of film is structured (concept explainer, data story, launch reveal, and so on) and a router. |
| `worlds/` | Visual worlds: colors, type, texture, motion feel. |
| `shots/`, `recipes/` | Shot intents and how one shot is built. |
| `books/` | Craft playbooks (scripting, motion design, sound design, review loop). |
| `judgments/` | Lessons and rules learned from earlier films. |
| `concepts/`, `generative/`, `versions/` | Supporting reference material. |
| `preferences/` | Preference cards (`global.md`, by purpose and by style) written by `tools/prefs.py` from the feedback ticked at the end of a film; later runs pick the cards by purpose and style, and roles read them first. Feedback from runs with no purpose set goes to `unsorted.md` and is not applied automatically. |
| `styles.json`, `samples.json`, `portfolio.md`, `capabilities.md`, `voices.md`, `cost.json`, `voice-default.json` | Data the app reads: style cards, the sample film list, the film register, the capability inventory, narration voices, the cost card assumptions and the default narration provider. |

## Install and Setup flow

Install is through Kiro Crew's Discover page, not an installer script:

1. Install **Video Builder team** from Discover and enable it. Kiro Crew registers the 18 role templates from `app.json` `agents`, and asks the owner to approve `sessionApproval`, which lets the app set the sessions it opens to auto-approve (`POST /api/chat/mode` for that one slot). Without it every agent step waits for a click.
2. Open the app page and use the **Setup** panel (`ui/src/board/Setup.tsx`, `backend/team/setup.py`).

Setup does two things.

**It checks the machine** (`GET /setup/status`, `Setup.checks`): Node 22 or newer, `ffmpeg`, `ffprobe`, `git`, Google Chrome or Chromium, Python 3 with `pillow` and `numpy`, 5 GB free disk, and 16 GB RAM as a recommendation. It also checks the narration provider chosen in `knowledge/voice-default.json` (`polly`, `edge` or `none`). Setup only reports; it installs nothing and gives the command to run.

**It creates the Crew parts that are missing** (`GET /setup/plan`, then the page makes the calls):

1. Workspace `video-dlc` (`POST /api/workspaces`, directory `~/workplace/video-dlc`).
2. One member per role template, named `vdlc-<role>` (`POST /api/agents`, `kiro_agent: "kirocrew"`, workspace `video-dlc`). A member is a seat on the workspace's Agents page: a node waits until its member exists. The prompt comes from the registered template, not from the member.
3. The knowledge source `Video Builder knowledge base`, a local folder pointing at `knowledge/` (`POST /api/knowledge/sources`, then `.../{id}/confirm`).

Setup never changes something that exists, so running it again is safe.

**Why the page makes the calls, not the backend.** Kiro Crew refuses an app token on `POST /api/workspaces`, and creating members is the dashboard owner's decision too: only the dashboard owner may create workspaces and members. The backend can only read them (`setup.plan()` returns the list of calls). The React page runs those calls with `useAppApi`, which carries the owner's own session, one step at a time, and reads `status` again at the end. The backend's own routes are also owner-only (`httpkit.Kit.guarded`).

Setup reads `team/team-story.json` for the workspace and knowledge names. It counts every template in `agents/`, so it wants 18 members, although the story flow uses five of them (researcher, story director, scene maker, sound designer, taste critic).

For a development copy, `scripts/dev-install.sh` builds the UI, installs or updates the app in a local Kiro Crew, grants the narrow per-app trust, enables it and prints hook health.

## Running the tests

Backend, from the repository root:

```
python3 -m pytest tests
```

`tests/conftest.py` points `VIDEO_TEAM_CONTENT_ROOT` and the default team at `tests/fixtures/upstream/`, so the engine tests run on sample teams, not on this app's teams. Tests use fakes for Kiro Crew, aiohttp and the agent manager (`tests/teamkit.py`, `tests/http_fakes.py`).

UI:

```
cd ui && npm ci && npx tsc --noEmit -p tsconfig.json && npx vitest run
```

To build the bundle Kiro Crew loads: `cd ui && npm run build`, which writes `ui/dist/index.mjs`. To check role templates: `python3 scripts/build_agents.py --check`.

## Known limits

- One run at a time. `create_run` and `retry` refuse while another run is active; a run waiting at a human gate does not block a new one. Tool nodes also run one at a time across runs.
- Only macOS and Linux (`app.json` `platform`). Tool commands run through `zsh` or `bash -lc`.
- Tool jobs are in memory. If the app restarts during a render, the command starts again from the beginning.
- Fix rounds continue the role's own session. A fresh session is used only when continuing fails, and it gets a summary of the earlier rounds.
- `review_rounds` is one counter for the whole run, shared by every reviewer.
- The story flow has no app-side checks (no `test_command`, no `test_owners`), so the test wall stays empty and nothing is sent back by a failing check. Its `cut` and `deliver` tool steps measure loudness and make contact sheets. The check files compiled from a shot contract (`checks/spec2checks.mjs`, `checks/bounce.mjs`) and the app-side test run belong to `team-video.json`.
- The page never sends `team`, so `team-video.json` can only be started by calling `POST /runs` with `"team": "team-video.json"`. It is not routable by keywords and is not exercised by the Setup panel or the README.
- Setup reports a missing Python package or Node but does not install it.
- Setup creates a member for all 18 templates even though the default flow uses five.
- Some backend code and some option names come from the engine this app was derived from (local site preview, deploy, company standards, delivery tags, amounts in yuan on send-backs). The shipped teams do not use them.
- Narration needs a text-to-speech service. Amazon Polly (default) and Edge send the narration text off the machine; only `none` keeps it local.
- The cost card compares credits and elapsed time to a traditional-production estimate whose unit prices are assumptions in `knowledge/cost.json`.
