# Changelog

## 0.4.1

Security: nothing the backend writes, copies, removes or runs depends on what the agents left where they can write.

- Files the backend writes, copies or removes under the run folders (`~/workplace/video-builder-team/`), the app folder and its data folder never follow a link: every path is walked from its folder one name at a time without following links (`backend/team/safefs.py`). A file is written to a temporary file with an unguessable name and renamed into place; a link in the way is refused; a copy keeps a link only when it stays inside the copied folder and leaves out any other; a removal removes the link, not what it points to. This covers the decisions file, the review documents and `project.json` written into the run branch, the tool logs, the copies of the starter and the spec packs into a new run and of the shared folder into a branch run, the placeholder fill, the shared-folder links, the worktree folders removed before they are made again, `.git/info/exclude` and `.git/config`, the poster and thumbnail caches, the uploads, and each run's `run.json` and `events.jsonl`. The JSON files the backend reads back from a run's worktree are opened the same way.
- `site.json` and `sessions.json` moved into `state/` in the data folder (moved once, on start). `state/`, `runs/`, `uploads/` and `library/` are declared in `agentReadOnlyDirs`, so agents can read them and write nothing there.
- Before it stops a site left running, the app checks what the system says about that process: it leads a session of its own, its working folder is a run's worktree, and its command line ends with `node <entry>`. A `site.json` that names any other process leaves it running.
- Also inside Kiro Crew's sandbox now: the ffmpeg call that takes a film's poster frame, the asset library's ffmpeg thumbnails and its `tools/*.py`, Setup's version checks, and the `node --version` lookup (a program on PATH or under `~/.nvm` may be one an agent put there). `lsof` and `ps` are taken only from the system's own folders.

## 0.4.0

First release for Kiro Crew Discover.

- English throughout: the board, the messages, the 18 role definitions, the team files, the knowledge base and the film project template.
- Installs from Discover. Kiro Crew registers the role templates when the app is enabled; the in-app Setup panel checks ffmpeg, Node, Chrome and the Python packages, then adds the workspace, the team members and the knowledge source in one click.
- English narration by default (Amazon Polly neural voices; Edge online voices as an option). The narration text leaves your machine for every option except "no narration".
- Film project tools run on macOS and Linux.
- A new icon, and a poster for each style card.
- The backend runs what the agents wrote inside Kiro Crew's sandbox (`run_sandboxed_async` / `sandboxed_argv_async`, `standard` tier): the tool steps (voice, skeleton, render, deliver), the checks and every `git` call. Where the host cannot sandbox a command, that step stops.
- Narration uses Polly's generative engine first, then long-form, then neural.
- Scene snapshots go to `.snap/` so the scene roles can read them; the Sound Designer uses a music track you download yourself (`knowledge/music.md`).
- The preference library ships with ten cards learned while the two sample films were made.
- The two sample films are release downloads, not part of the repository.
