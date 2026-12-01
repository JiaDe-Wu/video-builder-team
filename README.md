# Video Builder team

A team of expert agents in Kiro Crew that turns your brief and your slides into a 1-5 minute narrated explainer video. You work with them at four gates: you pick the story, approve the script, discuss the review and send the film back until it is right. What you tell them is kept for the next film.

## Two films made with this app

| [![AI-DLC 101](docs/images/hook-ai-dlc-101.jpg)](https://github.com/JiaDe-Wu/video-builder-team/releases/download/v0.4.0/ai-dlc-101_zh_en-subs.mp4) | [![Agent-DLC 101](docs/images/hook-agent-dlc-101.jpg)](https://github.com/JiaDe-Wu/video-builder-team/releases/download/v0.4.0/agent-dlc-101_zh_en-subs.mp4) |
|---|---|
| **AI-DLC 101** (2:16). Why teams with AI coding tools did not get faster, and what the AI-DLC method changes. | **Agent-DLC 101** (1:44). How to take an agent from POC to production with an evaluation-driven flywheel. |

Both films are in Mandarin with English subtitles. They were made with the Mandarin version of this app, by the author working through every gate. Click a picture to download the film (about 10 MB each). To play them inside the app, save each file as `samples/<id>/film.mp4` (`ai-dlc-101`, `agent-dlc-101`); the **Sample films** window then plays them.

## What it is and who it is for

Video Builder team is a Kiro Crew app. It is for product managers, solutions architects, sales and trainers who need to explain a product or method on video and have a deck and a document, not a video team.

You bring the brief, the facts and the judgement. The agents bring the craft: story, script, animated scenes in code (HyperFrames), narration, music, sound and the cut. **It does not make a good film in one click.** Both sample films became good because the author argued with the agents at the gates, chose between their proposals and sent the film back with specific notes.

## How it works

![How a film is made](docs/images/flow.png)

| Step | Who | What happens |
|---|---|---|
| Read the material | Researcher | Reads your brief and every uploaded file; writes the facts the film may state (each with its source) and the one core value |
| Propose | Story Director | Writes three different stories and the closing line |
| **Gate 1: Pick the story** | **You** | Pick one story, or tick several to make several films at once. Check the closing line: it is the sentence the film ends on. Rewrite it under *Other* if it is not how you would say the value to a customer |
| Write | Story Director | Writes the script lines, the scenes and the narration parts |
| **Gate 2: Approve script lines** | **You** | Read the lines aloud. Is every question in your brief answered by a line? Are the key numbers spoken? Changing words here is cheap |
| Make | Voice tool, 4 Scene Makers in parallel, Sound Designer, cut tool | Synthesizes the narration; builds each scene as animation and checks it against snapshots; scores the music and effects; renders the film with contact sheets and a loudness check |
| Review | Taste Critic | Watches the cut and lists at most five fixes, biggest first |
| **Gate 3: Read the review** | **You** | Add what only you know: the core message, a missing fact, the length you want. Click **Discuss** to argue with the critic before you approve. Your comment outranks the review |
| Finish | Scene Maker | Makes the top three fixes and renders again |
| **Gate 4: Watch the film** | **You** | Watch once without pausing. Approve, or **Send back** with which seconds, what to change and what must stay. Tick the notes worth keeping |
| Remember | Preference tool | Turns the notes you ticked into preference cards (next section) |

At every gate you have three buttons: **Approve**, **Discuss** (the agent answers and may change its own documents; the gate stays open) and **Send back** (write who and what, for example `Send back: Story Director. Line 24 should end on the customer's pain.`; that agent redoes its part and the film comes back to the same gate). Each gate also shows a short *What to check* line.

### What the two sample films took

From the app's own run records:

| | AI-DLC 101 | Agent-DLC 101 |
|---|---|---|
| What went in | A 1,800-character brief, a slide deck, a specification PDF, a logo | A 4,100-character brief, a PDF, a logo |
| Gate 1 | Ticked two of three stories; both were made, this one was kept | Picked the story; rewrote the closing line |
| Gate 3 | Not in the app yet (added later that day); the author asked the finishing agent directly to add a section explaining how AI-DLC works | Discussed the ending with the Taste Critic once |
| Gate 4 | Sent back three times: the ending should land on the method and the change it brings; name the common pains; the first 90 seconds were too slow, cut them to under 50 | Sent back once: the ending should land on POC-to-production and the flywheel; the fix on screen should be a tool lookup, not a hard-coded prompt |
| Length, first cut to final | 90 s → 140 s → 180 s → 136 s | 96 s → 99 s → 104 s |
| Time | Not comparable: two lanes stalled overnight | 5 h 11 min from start to sign-off: 56 min of machine work, 4 h 15 min waiting for the author at gates. First cut after 64 min |
| Crew credits | About 74 recorded; the two stalled lanes logged none, so the real figure is higher | 192 |

## What it is worth

Measured on Agent-DLC 101, a 104-second film:

| | This app | Source |
|---|---|---|
| Machine time | 56 minutes | Run record |
| Your time | The gates; in this run the author took 4 h 15 min between gates, spread over one evening | Run record |
| Crew credits | 192 | Run record |
| Money | About $7.70 at $0.04 per credit | **Assumption**: the credit price is written from memory, not verified |

A traditional outsourced 2D explainer is often quoted around $1,100 per finished minute and about 10 working days. **Both figures are assumptions that have not been checked**; the app's cost card uses them only until you put in a quote you have actually paid (`knowledge/cost.json`).

## It learns your taste: preference cards

The last node of every run is **Remember preferences**. It works like this:

1. At **Gate 4: Watch the film**, the app lists the notes you gave in this run (gate comments, discussions, send-backs) and asks which to keep. Tick the ones that should hold for future films. Nothing is kept unless you tick it.
2. Each ticked note becomes a card in `knowledge/preferences/purpose-<purpose>.md` (for example `purpose-explain.md`), in your own words, marked *Trial*. Runs without a purpose put it in `unsorted.md`, which is never applied until you move the card.
3. When the next film starts, the app picks the cards for that film's purpose and style, plus `global.md`, and writes them into the run as `docs/preferences.md`. Every agent reads it before working, and says which cards it applied.
4. A *Trial* card that is used in two finished runs without being overturned becomes *Stable*.
5. See the cards in **Asset library → Preferences**. To change one, edit its text in the `.md` file or delete it.

The app ships with ten cards learned while the two sample films were made, for example "Close on the customer's biggest pain and your answer" and "Say the key numbers and the mechanism out loud and show them on screen".

## Quick start: make a film like the samples

1. **Install and run Setup** (see [Install](#install)). Choose Amazon Polly for narration if you can, and add music (see [Music](#music)).
2. **Click New requirement, then *Explain a product or method*.** Replace every `[bracket]`. The samples worked because their briefs said who watches and where; the one sentence to remember (the customer's biggest pain and your answer); the pains customers hit, with one sourced figure; how it works, with the real numbers of phases, steps or agents; and which product delivers which part. One line is not enough.
3. **Upload your material under Materials:** the slide deck, the specification or one-pager, and the logo. The team reads them in full.
4. **Gate 1 (about 5 minutes in):** pick the story; check and, if needed, rewrite the closing line.
5. **Gate 2:** read the script lines aloud and fix the words now.
6. **Gate 3 (30-60 minutes in):** add what only you know; discuss with the critic.
7. **Gate 4:** watch, then send back with specific notes until you would show it to a customer. Each round takes about 10 minutes and about 10 credits; the samples needed one to three rounds.
8. **Tick the notes worth keeping** when you approve.

## Install

You do not run an installer script.

1. Open **Discover**, search for **Video Builder team**, and click **Install**. Until it is in the catalog, install it from this repository:

   ```bash
   kirocrew app install https://github.com/JiaDe-Wu/video-builder-team
   ```

2. Enable the app on its page in the dashboard (`/apps/detail/video-builder-team`); `kirocrew app enable` alone does not turn it on. Kiro Crew asks two things:
   - **Trust.** The app has a Python backend and its steps run node, ffmpeg and Chrome, so Kiro Crew asks before it runs it. A Kiro Crew with `agent.apps_allow_third_party` off refuses an untrusted app with `app_execution_denied`; trust it with `agent.apps_trusted: ["video-builder-team"]` or in the trust dialog.
   - **Session approval.** The sessions the app opens run file edits and shell commands without asking each time. Without it every agent step waits for a click and runs stall. Your other sessions are not changed.
3. Open **Apps → Video Builder team** and run **Setup**. It checks your machine and creates the workspace, the team members and the knowledge source. It is safe to run again.

You need a Mac or Linux machine with:

| Requirement | Why |
|---|---|
| Kiro Crew 0.13 or later, logged in, with credits | Agents are Crew sessions that spend your credits |
| Node 22 or later | Renders the animation |
| ffmpeg and ffprobe | Encodes video and audio |
| Google Chrome | Frame capture for checks and previews |
| Python 3 with `pillow` and `numpy` | Image and audio checks |
| 5 GB free disk, 16 GB RAM recommended | Each run keeps its own repository and outputs |

Setup reports what is missing on this machine and the command that fixes it; it does not install tools itself. It adds only the Kiro Crew parts (workspace, members, knowledge source).

## Music

The app does not ship music. Put one or more MP3 tracks in `<app dir>/assets/music/` yourself, from a source whose licence lets you use them in your films. `knowledge/music.md` lists the nine Pixabay tracks the author uses, with links and file names: download them from Pixabay under its licence (free to use in your films, no attribution required, the audio may not be redistributed on its own). The Sound Designer picks one track per film and mixes it under the narration. With no track, it writes a synthesized chord-and-kick score, which sounds thinner.

## Narration: where your text goes

Narration needs a text-to-speech service, and there is no fully local option. Pick one in Setup:

| Option | Where the narration text goes |
|---|---|
| Amazon Polly (default) | Your own AWS account. Needs AWS credentials with `polly:SynthesizeSpeech`. Whether this is allowed depends on your data classification. The app asks for Polly's generative engine first, then long-form, then neural, whichever the voice and region offer |
| Microsoft Edge online voices | Microsoft's online service. No key. On 2026-11-27 the service refused the `edge-tts` client with HTTP 403 |
| No narration | Nothing leaves your machine. Turn off narration on each run |

Do not use a service you have not cleared for confidential content.

The sample films used a Mandarin voice that takes a tone instruction per act. Polly and Edge voices do not, so an English film carries its tone through the acts, speed and pauses in the script. Listen to the first cut before you send it on.

## Known limits

- English narration, music and sound have not been signed off by a person in testing. Listen before you share a film.
- The two sample films were made with the Mandarin version of the app.
- Films over 3 minutes are untested; split anything over 5 minutes.
- Starting more than two branches at once slows a run noticeably.
- Preferences are instructions the agents read, not model training.
- The cost card's unit prices are assumptions; set your own before you quote it.

## What the app changes on your machine

- Registers a workspace `video-dlc`, the `vdlc-*` members and a knowledge source, through Kiro Crew's API, when you run Setup.
- Creates `~/workplace/video-builder-team/` for run repositories and outputs. It grows with every run, and many runs take gigabytes.
- Writes preference cards to `knowledge/preferences/` in the app folder when you tick notes at Gate 4.
- Writes a service key to disk only if you choose a service that needs one. It opens no listening socket.
- Runs everything that touches what the agents wrote inside Kiro Crew's sandbox (the `standard` tier): the tool steps that voice, render and deliver the film (node, Chrome, ffmpeg, Python), the checks, every `git` call, the poster frame taken of a film, the asset library's thumbnails and tools, and Setup's version checks. Where Kiro Crew cannot sandbox a command, that step stops; it is never run outside the sandbox.
- Never follows a link when it writes, copies or removes a file in a place the agents can write (the run folders, the app folder, its data folder): a link in the way is replaced, left out of a copy, or refused, and what it points to is not touched.
- Keeps its own state where agents can read but not write: `state/` (the site and the role sessions), `runs/`, `uploads/` and `library/` in its data folder are declared in `agentReadOnlyDirs`.

To remove it, uninstall the app in Kiro Crew, delete the `vdlc-*` members and the workspace, and delete `~/workplace/video-builder-team/` if you do not want the outputs.

## License and credits

Apache-2.0. Sound effects are CC0 (sources in `assets/sfx/SOURCES.md`). The orchestration engine is derived from aidlc-team / kirocrew-team by ychchen, and is the same engine as [agent-rd-team](https://github.com/JiaDe-Wu/agent-rd-team). The sound engine in `kit/sfx` is MIT-licensed (`kit/sfx/LICENSE`). The two sample films are by the author and are not covered by the code licence.
