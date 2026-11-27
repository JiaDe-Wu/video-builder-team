---
title: "L0 form router: table of the 16 forms, lookup by enterprise scenario, how the 1.2 form proposal uses it, 14 general orchestration techniques"
date: 2026-11-01T09:22:35+08:00
lastmod: 2026-11-01T09:26:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# L0 form router

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: table of 16 forms in four groups; lookup by enterprise scenario (taken from survey section 2.1, 4 scenarios added, 3 "use rarely" entries changed); how the 1.2 form proposal uses it; 14 general orchestration techniques |

Used at 1.2 (the Director proposes form candidates), G0 (a person chooses the form) and 4.5 (the Line Producer updates status from the portfolio list). Data source: the form survey (475 open-source prompts from `awesome-opus5-5-videos/data/videos.json`, each read one by one; 248 of them have a clear form; one person did the reading and looked only at the prompts, not the finished films; limits are in survey section 8). Portfolio list: `../portfolio.md`.

## 1. Four groups, 16 forms

"Evidence" follows the survey counts: Strong = main form in 30 or more prompts; Some = 7–18; Weak = main form in 4 or fewer, so the structure and key points on the card were filled in mainly from common sense and the style handbook. "Status in this system" follows the portfolio list: Verified = a signed-off film exists; Has sample film = a film exists but is not signed off; Card only.

| Group | Form (short name) | Driver (primary; secondary) | Basic unit | Fits | Evidence | Status in this system |
|---|---|---|---|---|---|---|
| A follows the person | First-person monologue (`first-person-monologue`) | First-person narration; music as bed | Act | Culture / values, personal change, warm-up opening | Some (7 prompts; 0 for the Series 1 sub-type) | Verified (5 films in the portfolio list) |
| A | Character fable (`character-fable`) | Picture action; music, sound effects | Scene (one action beat) | Ideas / culture, training opening, team promotion | Some (13 prompts) | Card only |
| A | Multi-character sketch (`dialogue-sketch`) | Dialogue; character action, subtitles | Scene + dialogue turns | Customer-conversation practice, collaboration scenarios, compliance scenarios | Weak (3 prompts, no dialogue) | Card only |
| A | Talking head plus graphics (`talking-head-plus`) | Talking head; graphic cards, subtitles | Talking segment + graphic-card insertion point | Executive speeches, expert talks, customer testimonials, internal podcasts | Weak (4 prompts) | Card only |
| B follows the content | Concept explainer (`concept-explainer`) | Narration or on-screen text; diagram animation | Screen / step | Training, solution walk-through, explaining how something works | Strong (30 prompts) | Verified |
| B | Scale journey (`scale-journey`) | Camera movement; layer labels | Layer | Architecture explanation, infrastructure, "the journey of one request" | Some (9 prompts) | Card only |
| B | Timeline (`timeline-chronicle`) | On-screen text (year + event); music, narration | Time node | Retrospective of a history, annual review, technology evolution | Some (9 prompts) | Card only |
| B | Data story (`data-story`) | Data; narration or on-screen text | Data point | Reports, project results, case numbers | Weak (1 prompt; about 11 techniques seen in the films) | Card only |
| B | Before and after (`before-after`) | Two states in the same composition; narration or on-screen text | A pair of pictures | Improvement reports, rolling out a new process, introducing a tool | Weak (0 prompts; about 5 techniques seen in the films) | Card only |
| B | List countdown (`list-countdown`) | Numbered on-screen text; narration | Item | Top N, common mistakes, this quarter's priorities | Weak (0 prompts; about 17 techniques seen in the films) | Card only |
| C follows the interface | UI walkthrough (`ui-walkthrough`) | UI operation; music beats, short text | State / step | New feature launch, tool onboarding training, platform promotion | Some (15 prompts, 7 of them from the same template) | Card only |
| C | Story in the interface (`screen-story`) | On-screen text (messages, commands); operations, sound effects | One message / command / window event | Agent / AI tool explanation, incident retrospective, security reminder | Weak (3 prompts; about 9 techniques seen in the films) | Card only |
| D follows the rhythm | Launch reveal (`launch-reveal`) | Music beat + on-screen text; product picture | Beat / shot | Product / capability / methodology launch, kickoff-meeting opening | Strong (129 prompts) | Has sample film (`sample-agent-30s`, to be checked) |
| D | Manifesto / kinetic type (`kinetic-manifesto`) | On-screen text; music beat or the rhythm of the sentences | Phrase | Slogan, annual theme, values campaign, opening | Some (7 prompts) | Card only |
| D | Beat montage (`beat-montage`) | Music beat; picture, large type | Beat / bar | Annual review, team promotion / recruiting, event highlights | Some (18 prompts) | Card only |
| D | Viewer challenge / quiz (`viewer-challenge`) | Question on screen + a pause; narration | Question | Security / compliance, training opening | Weak (0 prompts; about 6 opening questions) | Card only |

The 248 films with a form split by group like this: A 27 (10.9%), B 49 (19.8%), C 18 (7.3%), D 154 (62.1%, of which launch reveal 129), 248 in total. Before and after, list countdown and viewer challenge have 0 prompts as main form.

## 2. Lookup by enterprise scenario

This table is judgment, not data: the survey has no internal enterprise films. The first 9 rows are taken from survey section 2.1; the 4 rows marked "added" and the 3 places marked "changed" were added by this file.

| Enterprise scenario | Consider first | Also possible | Use rarely |
|---|---|---|---|
| Training opening (60–90 seconds) | Character fable, concept explainer | Viewer challenge, multi-character sketch, first-person monologue | Launch reveal |
| Solution explanation | Concept explainer, before and after, scale journey | Story in the interface, data story | Beat montage |
| Product / capability launch | Launch reveal, UI walkthrough | Manifesto, scale journey (as the opening) | First-person monologue |
| Data report / WBR opening | Data story, before and after | Timeline | Character fable |
| Team promotion / recruiting | Beat montage, timeline | Talking head plus graphics, manifesto | Concept explainer |
| Security / compliance reminder | Viewer challenge, multi-character sketch, story in the interface | List countdown | Launch reveal |
| Culture / values | Manifesto, character fable, first-person monologue | Multi-character sketch | UI walkthrough |
| Agent / AI tool explanation | Story in the interface, UI walkthrough | Concept explainer, scale journey | Beat montage (changed: was "—"; the viewer has to understand new information) |
| Project retrospective / milestone | Timeline, before and after | Data story, multi-character sketch | Launch reveal (changed: was "—"; it comes across as overblown when explaining root causes) |
| Customer communication / sales conversation practice (added) | Multi-character sketch | Viewer challenge ("what do you say at this point?"), talking head plus graphics (expert demonstration) | Launch reveal, beat montage |
| Executive speech / expert talk (added) | Talking head plus graphics | Data story, manifesto (as a passage at the start or end) | Beat montage |
| Opening of a competition or report, with someone speaking after it (added) | Concept explainer, before and after, data story | Viewer challenge, first-person monologue (the portfolio list already has 5) | Beat montage (changed: low information; the person speaking next cannot pick it up) |
| New hires learning about the organization (added) | Timeline, list countdown | Talking head plus graphics, scale journey (zooming from one person out to the whole organization) | Launch reveal |

The first-person monologue is "consider first" or "also possible" in 3 scenarios, but it already holds 5 of the 6 films in the portfolio list; under step 5 of section 3, recommending it requires a stated reason and an explicit confirmation by a person at G0.

## 3. How the 1.2 form proposal uses this router

1. **Read the audience and occasion from 1.1**: what the audience knows now; where in the event the film sits and who speaks before and after; whether it plays aloud in the room or as a muted loop; the length cap (`spec/film.json` from 0.3). Then look at the materials from 0.2: is there one person's experience, one problem that must be explained, a real interface that can be recorded, reliable numbers, footage of people, usable music.
2. **Look up**: find the scenario in section 2 and list "Consider first" and "Also possible". If the scenario does not match, judge by the "Driver" and "Basic unit" columns of section 1: the strongest thing in hand is one person's experience (A), one problem to explain (B), an interface that can be recorded (C), or a piece of music or a slogan (D).
3. **Exclude by constraint**:
   - Muted autoplay: forms driven by narration, dialogue or a talking head must change to on-screen-text driven, otherwise exclude them;
   - No real interface to record: use group C with care, and mark a mock interface as such (item 3 of the form scoring items of `UI walkthrough`);
   - No numbers with a stated basis: do not choose data story;
   - No footage of people: do not choose talking head plus graphics;
   - Film longer than 60 seconds: manifesto and beat montage serve only as the opening or ending passage; choose another main form.
4. **Choose 2–3, from at least two different groups** (stage definitions, 1.2). A film has one main form; a long film can use forms in sections (example: manifesto for the first 20 seconds, concept explainer for the body); 1.5 states which card each section belongs to and the seconds of each.
5. **Check against the portfolio list** `../portfolio.md`: if the recommended form is the same as one of the last two films, state the reason; if the same form already accounts for 3 of the last 10 films, a person must confirm it explicitly at G0. The first-person monologue currently triggers both.
6. **Write seven items for each candidate** (stage definitions, 1.2), taken from the form card:
   - Form card short name;
   - World and engine: "Usual worlds and engines" on the card; the engine defaults to HyperFrames native;
   - A 50–100-word picture of it: written from the card's "Staging notes" (first 2 seconds, middle progression, ending);
   - Basic unit and driver: the card's "Stage slots" table;
   - Film length: pick one of the three columns in the card's Structure, or explain how to scale it;
   - Why it suits this audience: cite 1.1;
   - Risk: from the card's "Anti-patterns", the one most likely this time; for a form with weak evidence or card only, write "weak evidence, no sample film in this system";
   - Recipes or blocks used: the card's "Recipe table"; places that say "Missing:" count as risk.
7. **Samples**: for candidates with weak evidence or card only, produce 1–3 samples if possible (HyperFrames block screenshots or a contact sheet of a reference film), placed in `docs/sheets/1.2-*.jpg`.
8. **After G0**: the Line Producer writes the chosen short name into `form` in `project.json`; every later "by form card" stage reads the slot table of `knowledge/forms/<form>.md`.

## 4. 14 general orchestration techniques [general]

Taken from survey section 6. These ways of writing appear again and again in the detailed prompts and are independent of form, so their scope is "general"; where they conflict with a form card, the form card wins.

1. **[general] Give the protagonist or the question within the first 2 seconds; no logo opener.** A question on screen (`howdevelop-733090` "What can one AI API become?"), a command to the viewer (`techhalla-498547` "STOP SCROLLING"), words landing on the beats one by one (`twoclipping-000267` "Bar 1: the hook lands word by word on the beats."), a dot or a cursor on black (`dale-vaz-879074`, `howdevelop-733090`). Timing: `daniel-haida-636937` "The first meaningful product moment should happen by ~2 seconds. No five-second logo intro."; `jhylee95-452427` "hook in the first second, then distinct beats for product proof and AI".
2. **[general] Fix the grid first, then place the events.** Music-driven films fix a BPM grid first (33 prompts require events on the beat; 120 BPM is the most common): `twoclipping-402193` "120 BPM, 7 bars, something happens on every beat."; `techhalla-498547` "Something must land on every beat for the first 16 beats; after that, every other beat is ok." Language-driven films place cues by phrase and do not force them onto beats: `gdgtify-929495` "Use a cue sheet based on phrases, pauses, and emphasis." `tools/tts.py` hangs the timeline on sentences, which matches the latter.
3. **[general] One shot, one idea; set the number of ideas by film length.** `daniel-haida-636937` "ONE SHOT = ONE IDEA.", about 4 ideas in a 15-second film; `ik-builds-585923` "a new idea every 1.5–2 s"; `brainextends-606193` "Most visual ideas last approximately one second". Content that must be read is much slower: `bilimfili1-459762` gives each feature at least 2.5 seconds; `aschapmann-724497` "keep each scene on screen long enough to read"; style handbook B uses 6–7 seconds per screen. Two tiers: one idea per 1–2 seconds when it only has to be "seen", one per 2.5 seconds or more when it has to be "understood".
4. **[general] The transition itself carries content: the next picture grows out of the previous one.** `howdevelop-733090` "Every transition should visually demonstrate a feature, rather than simply replace one title card with another."; `daniel-haida-636937` wants the viewer to feel "“Of course the next scene came from that.”" (the chart line becomes the edge of a receipt, the gold capsule becomes the invoice button); `twoclipping-496100` "Every scene is made out of the previous one: nothing fades, blurs or cuts."
5. **[general] Text goes in order: the old leaves first, then the new arrives.** `brainextends-606193` "Outgoing titles must disappear before incoming titles occupy the same space"; `verbove-268381` "Content enters after its container starts morphing and leaves before the next morph so text never overlaps"; `ik-builds-585923` "never cover an exit".
6. **[general] A reveal has four steps: prepare -> build up -> burst -> settle and hold.** `op7418-814408` writes an unboxing as five stages (prepare, upgrade, build up, burst, reveal and settle), with the build-up about 1 second: "the more the subject shakes the harder it shakes, light leaks through the cracks, particles are pulled toward the center, the sound effect keeps rising in pitch; at the last moment it is crushed flat", and at the reveal "other elements retract or fade out". Counterparts in finished films: `twoclipping-000267` puts the unveiling on the drop; `twoclipping-496100` "holds black for a beat" and then resolves into the next picture; the ending hold (`daniel-haida-636937` "The final frame must have enough stillness to register.").
7. **[general] Leave one still moment in the whole film, at the place of greatest change.** `gdgtify-929495` "Allow at least one 400ms moment of absolute stillness."; `daniel-haida-636937` "The rhythm briefly slows."; `pound75423-464968` puts quiet pictures in low-energy passages. This agrees with style handbook 5.3, "leave the music completely stopped once or twice in a film".
8. **[general] It must be understandable on mute.** `howdevelop-733090` "The story must also work muted."; `gdgtify-929495` "The complete speech must be understandable without audio."; `astrothewizard-618782` "Burned-in captions, since most people watch on X with the sound off"; `l3d1c-632524` "Captions are measured in the real font and shrink to fit the 9:16 safe zone".
9. **[general] On-screen text has hard rules.** `twoclipping-000267` "No full stops in on-screen text."; `techhalla-498547` "Supporting crumbs (mono, ≤18 chars, never full sentences)"; `daniel-haida-636937` at most 3–4 words per sentence; `ik-builds-585923` "Name what the product learns, never the abstraction.", so no animation jargon appears on screen.
10. **[general] Use only real material and numbers with a stated basis.** `verbove-268381` "Real UI. Real data. No placeholders."; `bilimfili1-459762` "Nothing made up: every number and label on screen comes from the recordings."; `ik-builds-585923` "No invented results: no %, multipliers, customer names or figures."; `stokebuilder-356793` "Copy must be verbatim or faithful to what's said. Never invent facts, numbers or quotes." This agrees with the content red lines in style handbook 5.4.
11. **[general] Use one running element to string the shots together.** `brainextends-606193` keeps one player bar through the middle: "This recurring player connects the changing shots"; `gdgtify-929495` lets keywords carry the structure; `twoclipping-496100` reuses the opening iris at the end.
12. **[general] Sound: one light sound effect for each element that appears, quiet the rest of the time; align effects by their peak.** `aschapmann-724497` "add one soft sound effect for every element that appears and silence otherwise"; `twoclipping-000267` "Place each sound effect so its measured peak, not its file start, lands on the event."; `kamstudiolabs-100086` lets the sound tell half the story.
13. **[general] Look at the beat table and the still frames first, then render the whole film.** `twoclipping-402193` "Ask me for the inputs, then show me the state list on the beat grid before you write any code."; `l3d1c-632524` "It rendered about 20 stills and tiled them into one contact sheet"; `fr-sorrentino-871017` "storyboard first, one still per beat, then many rounds of notes"; `gdgtify-929495` asks to check 8 frames and confirm the lines read in order.
14. **[general] Organize a promo as one story, not as a feature list; slow the first version down one notch.** `aschapmann-724497` writes 30 seconds as four parts: "why the market matters, why it's painful today, how [product] fixes it, what you get"; `daniel-haida-636937` "Do not make this a list of five features." Shot speed: `jake11moran-414633` "aim for half the speed you'd default to", push-ins and pull-outs of 1.5–3 seconds; the rework note in `sachaarbonel-673648` is "it is a bit too fast and bumpy".

**Relation to the Director's output**: the longest and most detailed prompts in the survey (`daniel-haida-636937`, `howdevelop-733090`, `gdgtify-929495`, `techhalla-498547`, `twoclipping-496100`, `brainextends-606193`) all write the orchestration as a timetable by second or by beat, giving the picture, text and transition logic of every section. The 1.6 script written to the form card's "Unit table" is exactly such a timetable, and it makes changing the form easier than starting with a narration draft by default.
