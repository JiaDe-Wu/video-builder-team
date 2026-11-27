# Changelog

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
