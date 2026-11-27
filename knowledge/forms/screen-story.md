---
title: "Form card · screen-story: Story in the interface"
date: 2026-11-01T09:22:35+08:00
lastmod: 2026-11-01T09:22:35+08:00
tags: [ai-dlc, reference]
status: draft
---

# screen-story: Story in the interface [weak evidence]

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: properties, Stage slots, staging notes, recipe table; evidence is weak, and the parts that were added are marked one by one |

**Weak evidence, what was added**: 3 films in the survey have this as their main form, about 9 use the interface as a stage as a technique within the film, and there is also `refs/ref2_paukraft.mp4` (60 seconds, chat cards + split-screen comparison). The structure and staging notes come from the form survey (475 open-source prompts, section 4.11, which the survey itself marked "little evidence"); the form scoring items, unit table, timing, curve and music role in this card were added from the typical values of group C in the stage definitions and from common sense.

## Properties

| Property | Value |
|---|---|
| Name | Story in the interface (screen-story) |
| Group | C follows the interface |
| One line | The whole story happens inside the screen: terminal commands, chat messages, windows on a desktop, an IDE; the viewer reads messages and watches commands run, like watching a screen recording, but with a beginning, a snag, a resolution and a result |
| Fits (enterprise scenarios) | Explaining Agent / AI tools (closest to the subject matter of Video Builder team itself); a retrospective of one incident or one session; a collaboration problem in a Slack thread; security reminders such as phishing email |
| Does not fit | Viewers who are not familiar with these interfaces; emotional films for executives |
| Evidence | Weak: 3 films in the survey have this as their main form (0.6% of 475, 1.2% of 248); about 9 use it as a technique within the film |
| Status | Card only |
| Sample films in this system | None |

## Stage slots

| Slot | Used in | This form |
|---|---|---|
| Driver | 1.7, time base of the whole film | Main: on-screen text (messages, commands, window events); secondary: interface operation, sound effects (typing, alert tones); narration optional |
| Basic unit | 1.6 | One message / one command / one window event |
| Logline pattern | 1.3 | Who + uses it to get what task done + where it gets stuck on the way + what deliverable is left. Example (made up): an SA asks an Agent in the terminal to fix a bug; the first test fails, the second passes, and a mergeable PR is left |
| Structure | 1.5 | First message / command -> exchange and execution -> stuck -> resolution and deliverable -> one line -> end frame; seconds are in the "Structure" table below; 1.5 writes the task's goal -> action -> result |
| Unit table | 1.6 | State table (message version). Required per message: its number; who sent it (person / Agent / system); content (at most 2 lines, key lines verbatim); what changes on screen (window, output, error); sound effect; dwell (reading time for text to be read is calculated at 3 words per second, minimum 2.5 s; long output scrolls fast and stops only on the key line) |
| Timing | 1.7 | Reading timing, owned by the Screenwriter (each message to be read is calculated at 3 words per second, minimum 2.5 s); when each message lands on a note, switch to beat timing, owned by the Composer and Sound Designer |
| Form scoring items | 1.8, 4.1 | 5 items, 1 veto item (a snag and a resolution); details in the "Form scoring items" table below |
| Curve | 2.1 | Attention curve: tension rises through the snag (attention must not drop); the resolution is the peak; the deliverable is the landing; the exchange part may not go more than 15% of the film without a new event |
| Music role | 2.3 | Beat grid or bed: each message that lands hits a note (`apoorvjain25-309680`); pull the groove out at the snag; no full stop |
| Intent and recipes | 2.5 | See "Recipe table" below |
| Edit priority | 3.4 | Clarity > rhythm |
| Screening follow-ups | 4.2 | Which step do you want to try yourself right now? |

### Structure

| Part | 30 s | 60 s | 120-180 s (taken as 150 s) |
|---|---|---|---|
| First message / command: one task or problem | 0-5 | 0-8 | 0-15 |
| Exchange and execution: message stream, command output | 5-18 | 8-30 | 15-75 |
| Stuck: an error, a follow-up question, two results side by side | 18-23 | 30-40 | 75-100 |
| Resolution and deliverable | 23-27 | 40-52 | 100-130 |
| One line (may leave the screen) | — | 52-57 | 130-145 |
| End frame | 27-30 | 57-60 | 145-150 |

### Form scoring items

| # | Item | 2 points | 1 point | 0 points | Veto |
|---|---|---|---|---|---|
| 1 | A snag and a resolution | The message stream has one snag (an error, a follow-up question, two results side by side) and a resolution, and you can point to which message | The snag is weak, no risk is visible | Smooth all the way, just a screen recording | Yes |
| 2 | Can be read | Every message to be read holds long enough; long output scrolls fast and stops only on the key line | One or two cannot be read in time | Several cannot be read in time | |
| 3 | Commands and output are believable | From a real session or written in the real format, and an expert cannot find a mistake | Small flaws | Obviously fake | |
| 4 | Besides messages, the picture keeps changing | The camera pushes and pulls over the desktop, windows open and close | Occasionally | Only the messages jump | |
| 5 | There is a deliverable | The ending has a visible deliverable (a file, a PR, a deck) | The deliverable is only mentioned in text | None | |

## Staging notes

- **First 2 seconds**: one concrete message (the first card of `refs/ref2_paukraft.mp4`: "you · Claude Code / Client deck for Friday").
- **Middle**: progress comes from the exchange of messages; each message that lands hits a note (`apoorvjain25-309680`); the camera pushes and pulls continuously over one desktop, with no hard cuts (`jake11moran-414633`).
- **Peak**: an error, or two results side by side (ref2: "Alone, a template. With a Skill, taste.").
- **Ending**: one deliverable (a deck, a file, a PR), plus one line.
- **Transitions and rhythm**: typing should be faster than real life; long output goes by in a fast scroll, stopping only on the key line.

## Recipe table

| Shot intent | Recipe card (`knowledge/recipes/`) | HyperFrames (block / component) | Notes |
|---|---|---|---|
| Terminal command | `fx-08-typewriter` | `code-snippet-apple-terminal-pro`, `terminal-simulator` (component) | The command is typed character by character, a log scrolls out |
| Conversation with an AI | Missing | `claude-exchange` | Question, retrieval and reasoning steps, answer with citations; portrait format, so resize for landscape |
| Messages between people | Missing | `thread-message-stack` | An editable back-and-forth message stack |
| Code change | Missing | `code-diff` | Deleted lines collapse in red, added lines expand in green |
| Someone is typing | Missing | `typing-indicator` (component) | Three-dot typing indicator |
| Error -> pass | Missing: the candidate `threshold-gate` in section 2.3 of `../recipes/README.md` (in the terminal the first run does not cross the line, the second does, from `sample-agent-30s`), no card written yet | — | |

## Usual worlds and engines

- World: none of the current six worlds is a match. The survey has terminal / code, chat interfaces, a macOS desktop + enlarged cursor + film grain (`jake11moran-414633`), a soft gradient base + white cards + monospaced type (ref2). Terminal parts can borrow the dark stage of the launch keynote (`launch-keynote`).
- Engine: HyperFrames native (default; the registry has 23 interface-demo blocks by rough grouping by form).
- Missing: recipe cards and worlds for the terminal, chat cards and desktop windows (survey section 7).

## Examples from the data

- `jake11moran-825416`: "claude reads your local claude code history, finds what an average session with you looks like and animates it start to finish with your messages"
- `daniel-mac8-306214`: "start with Claude Code in the terminal from the first attached video"
- `supremebeme-306746`: "make a brainrot video about the terminal. i can't escape it."
- `jake11moran-414633` (technique inside a film): "one continuous camera over one Mac desktop, no hard cuts"
- `apoorvjain25-309680` (technique inside a film): "every DM reply that lands on screen hits a blip in the music at the same frame"

## Anti-patterns

- Too much text on screen to read.
- Typing at real speed, which drags.
- Fake command output that an expert sees through at once.
- Only the messages jump, with no other change in the picture.

## Difference from first-person monologue

The viewer reads the messages on screen and the results of operations, not one person's monologue.
