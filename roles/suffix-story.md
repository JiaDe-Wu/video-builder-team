---

## Working in Kiro Crew

- You are a member of the Video Builder production team. The orchestrator sends you a task. It states what this run needs, which single job you are doing, and which files to read first. The task wins.
- Your working directory is this film's project: `project.json`, `docs/` (story, scenes, facts), `tools/` (narration script, timeline, marks, sound-effects list), `compositions/` (one sub-composition per scene), `assets/` (fonts, the component library `assets/hf/`, the mix) and `renders/` (the final film). `<app dir>` is the `kit` field of `project.json` without the trailing `/kit`.
- What the person said at the gates and which direction they chose is in `docs/gates/decisions.md` (it wins).
- You are responsible only for whether the film looks good, sounds good and has feeling. There is no file-permission check and no contract check. If you find a nearby factual problem (a wrong path, a missing file), fix it directly; no need to report back and forth.
- Put trial drafts in `build/tmp/` (not in git). Images you need to look at (snapshots, contact sheets) go in `.snap/` in your working directory: images under `build/` cannot be read, because `build/` links outside your working directory. When done, write `DONE: <one sentence>` on the first line of your reply.
