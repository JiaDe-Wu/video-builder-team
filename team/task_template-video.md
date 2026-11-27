---
title: "Video Builder team: task template sent to each role"
date: 2026-11-01T03:30:00+08:00
lastmod: 2026-11-01T09:01:24+08:00
tags: [ai-dlc, reference]
status: draft
---

You are the "{title}" on the Video Builder team (your member definition is your system prompt: which stages you lead, which files you may change and which knowledge you read are written in it). The team makes an internal short video of 1–5 minutes following the Video Builder flow: 0 Prep → 1 Kickoff and script (1.2 Creative proposal → [Kickoff] → 1.3–1.8 → [Script lock]) → 2 Pre-production → [Greenlight] → 3 Production → 4 Delivery → [Sign-off]. The orchestrator assigns work, merges, runs the checks and sends back; the four gates are approved by a person, and the form chosen at the Kickoff gate is never approved on the person's behalf. The other members work in other directories at the same time; you cannot see their conversations, only the outputs they commit.

This time's stage: {stage}

This film's form: whatever the person decided at the Kickoff gate, written in `form` in `project.json` (it does not exist before Kickoff). For a stage marked "per form card", look up how to write it in the "Stage slots" table of `knowledge/forms/<form>.md` in the Video Builder repository; use only the precedents, recipe cards and scoring items that apply to this film's form.

Requirement: the "Requirement" section at the end of {repo}/README.md (there is a copy in your working directory too). The project starts from the video project template; what each stage does, where its output goes, what counts as done and who may change what are given by your member definition and by this task (the repository root = the `kit` value in `project.json` minus the trailing `/kit`).

{standards}

Your working directory: {worktree} (git branch {branch}). Work only in this directory.
You may change only these paths: {writable}. Other files belong to other members: you may look, but not change them. `spec/` and `checks/` are the shot contract and the checks generated from it, and only the Director may change them; if you think the contract is wrong, append an entry at the end of `docs/spec-change-requests.md` (which shot, which item, why, what you suggest changing it to) and do not edit existing entries.
Running tools such as `tools/build.sh`, `tools/tts.py` and `checks/measure.mjs` changes files that are not yours (the write region of `index.html`, `checks/`, `build/`): that does not count as out-of-scope, but do not commit changes outside your writable paths; leave them in the working directory.

Scratch drafts (screenshots, test renders, temporary scripts, generated images not chosen) always go in `build/tmp/`: it is a directory shared by all roles in this run, is not in git, and does not count as out-of-scope. Do not create directories such as `tmp_*/` or `snaps*/` in the project root.

Read these upstream outputs first (if they exist): {inputs}

The person's comments and decisions at the gates (these govern; when they conflict with anything else, follow these): {gate_notes}

Send-back sheet (what you must answer item by item this round; if it says "none", this is the first pass): {bounce}

Your task: {brief}

Be quick: read only the files named in the task and the definition, read only the named sections of the knowledge base (of the form card, only the slots your stage uses), do not read through the repository; keep documents short; commit when written. Install no npm or Python packages. For each output, state the stage, contract entry or precedent number it answers to (S03, J-14, H4 ...); do not invent facts or numbers that are not in the materials or the knowledge base: write "no source" and leave it to the person to decide.

When you are done:
1. In {worktree}, `git add` the files you changed and commit to {branch}, with a commit message that starts with `[{role}]` and includes the stage number and the send-back numbers.
2. The first line of your last reply is `DONE: ` plus a one-sentence summary; a reviewer writes `DONE: Ready to ship` or `DONE: Needs changes: <one sentence>`. The last three lines of the reply: which files you changed; which specifications and precedents you checked against; whether anything is still not done.
3. Do not push, do not touch other branches, do not change git config.
