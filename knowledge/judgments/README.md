---
title: "Precedents: a person's corrections written as rules that can be self-checked"
date: 2026-11-01T01:41:29+08:00
lastmod: 2026-11-01T09:25:48+08:00
tags: [ai-dlc, reference]
status: draft
---

# Precedents

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: 18 user-taste precedents; a comparison with the video-shotcraft aesthetic precedents that were adopted |
| v0.2 | 2026-11-01 | Added the process precedents `process-lessons.md` (P-01 ... P-07) |
| v0.3 | 2026-11-01 | Changed for form-first v1.0: the precedent format gets a required field "Applies to forms"; 1.8 and 4.1 only check the precedents that apply to the form of this film; the precedents in all four files are tagged with the forms they apply to; process precedents are numbered up to P-09 |

Precedents are worth more than book summaries: each is a correction that a person on this team actually made. The Script Review (1.8) and the Final Review (4.1) check against the precedents, and the retrospective (4.5) appends new ones.

## Precedent format

Each entry has the format: **number | title** - occasion; the person's words (paraphrased); rule; self-check question; **applies to forms**; the Stage and roles it applies to.

**Applies to forms** (required) takes one of the three forms below (form short names and groups are in `knowledge/forms/_router.md`):

| Form | Example | When to use |
|---|---|---|
| `General` | Content red lines, number sourcing, process rules | Independent of form; true for any film |
| Group name | `A group` (follows a person), `B group`, `C group`, `D group` | True only within this group of forms |
| A list of form short names | `first-person-monologue`; `launch-reveal, kinetic-manifesto` | True only in those forms |

- If one precedent is partly general and partly true only for some form, split it into sub-rules a and b, each with its own applies-to-forms (example: J-14a General, J-14b A group). The number stays the same; citing J-14 means the whole entry.
- When 4.5 writes a new precedent and is unsure of its scope, write the narrowest one (the form short name of this film). If a film of another form later meets the same correction, widen it to a group name or `General`, and state in the version table which film the widening is based on.
- A subject condition (for example "when the film is about the relationship between people and AI") goes after the applies-to-forms, and does not replace it.

## How 1.8 and 4.1 use them

- Check only the precedents and sub-rules whose "applies to forms" includes the form of this film: those marked `General`, those for the group this film is in, and those that list this film's form short name.
- For the others, write "Not applicable (applies to forms: ...)"; do not score them and do not send back. If the applies-to-forms does not include this film's form, it cannot be used as a reason to send back.
- A precedent can be violated on purpose, but the reason must be written in the `docs/` notes of that film.

## Files

| File | Content | Distribution of applies-to-forms |
|---|---|---|
| `user-taste.md` | Corrections from this team's user (2026-10-27 to 11-01, Series 1 series of short films, all in the first-person monologue form) | 18 entries: General 8, A group 4, first-person-monologue only 3, split in two 3 (J-09, J-14, J-16) |
| `shotcraft-rules.md` | How the 27 video-shotcraft aesthetic precedents (Apache-2.0) were adopted, and what forms they apply to | General 24 (Q2, Q10, C3 carry the condition "when an interface / 3D appears"); true in a few forms only 2 (Q7, Q8); half general and half limited 1 (S1) |
| `asset-rejections.md` | Reasons assets were rejected at acceptance (appended automatically by `tools/assets.py reject`) | General by default |
| `process-lessons.md` | Process precedents: lessons the process itself produced in end-to-end trial runs (P-01 ... P-09), appended by the 4.5 retrospective | All 9 entries General |

Current state: all user-taste precedents come from one form (first-person monologue). The B, C and D groups have no precedent from a person's taste yet; after films in these groups are made, 4.5 must add the person's corrections to `user-taste.md`.
