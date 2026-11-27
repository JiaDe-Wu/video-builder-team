---
title: "Portfolio: the form, world, engine, duration and status of every film, and the portfolio guardrails for 1.2 / G0"
date: 2026-11-01T09:22:35+08:00
lastmod: 2026-11-01T23:00:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# Portfolio

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: the registry of films, the statistics and the guardrails |
| v0.2 | 2026-11-01 | One film was reclassified (a film's form is corrected in the registry; statistics and form-card status follow) |
| v0.3 | 2026-11-01 | Added the "Direction register" (angle, point of view, hook, payoff) |
| v0.4 | 2026-11-01 | Added section 5 "Sample library display" (title and one line); the sample-library cards of the Video Builder team app read this section (`tools/samples.py`) |

Used in 1.2 (the Director reads it before proposing forms), G0 (the person compares it when choosing a form) and 4.5 (the Line Producer registers the new film and updates form-card status from the portfolio). Duration is measured with `ffprobe` on the final film in `renders/`.

This file ships empty: the tables below hold no films. The team adds a row for each film that reaches sign-off (see section 1).

## 1. How to register

- In 4.5 the Line Producer appends one row at the end of the table, sorted by date, newest at the bottom; for existing rows only "Status" and "Notes" change.
- **Form short name**: the `form` in `project.json` (the file name in `knowledge/forms/`); write "—" for something that is not a film.
- **Engine**: `hyperframes` (HyperFrames native composition; the picture is HTML/CSS plus GSAP sub-compositions) or `canvas-kit` (the whole film is drawn on one canvas using `kit/kit.js`).
- **Status**: Signed off (passed G3, or a person chose to use it) / Sample (rendered but not signed off, including in-progress and waiting for G3) / Void (no longer used).
- Write "to be checked" for anything uncertain.

## 1b. Direction register (angle, point of view, hook, payoff)

From v1.1, 1.2 first produces creative routes (`concepts/README.md`), and the portfolio registers the route at the same time; the guardrails apply to routes too. The Line Producer fills this table in from how the film was actually put together.

| # | Film directory | Angle | Point of view | Hook | Payoff |
|---|---|---|---|---|---|
| (none yet: the team adds a row for each film that reaches sign-off) |

**Route statistics**: the Line Producer writes them here as films accumulate (which angles, hooks and payoffs have been used how many times). For the next film's 1.2: avoid the angle of the most recent films, and do not close with the same payoff every time.

## 2. Film list

| # | Film directory | Date | Form short name | World | Engine | Duration | Status | Notes |
|---|---|---|---|---|---|---|---|---|
| (none yet: the team adds a row for each film that reaches sign-off) |

## 3. Statistics

Computed from the film list above.

| Item | Count |
|---|---|
| (none yet: the team adds a row for each film that reaches sign-off) |

**By form** (the denominator is the films that have a form):

| Form | Films | Share | Of which signed off |
|---|---|---|---|
| (none yet: the team adds a row for each film that reaches sign-off) |

**By group**: counts of films in groups A, B, C and D (none yet).

**Form-card status** (by the rules in section 4): a form with at least one signed-off film is "verified"; a form with a sample film but none signed off is "has a sample film"; the rest are "card only". The Line Producer updates this in 4.5.

## 4. Portfolio guardrails

1. `knowledge/portfolio.md` registers every film: form, world, engine, duration and conclusion.
2. Read the portfolio before the 1.2 proposal. If the recommended form is the same as one of the two most recent films, write the reason; if the same form already accounts for 3 of the most recent 10 films, a person must explicitly confirm at G0.
3. Form-card status (verified / has a sample film / card only) follows the portfolio: a form is "verified" only when at least one film of that form has been signed off.

How this portfolio counts: the "most recent N films" are counted by date over the rows that have a form and whose status is not Void (motion-effect sample collections and similar do not count); rows on the same day follow the order in the table.

**Currently triggered**: nothing (the portfolio is empty).

## 5. Sample library display

The "Sample library" cards of the Video Builder team app read this section (`python3 tools/samples.py` generates `knowledge/samples.json` and the poster frames). One row per film; the directories match the film list above; the final film is by default the newest delivery version in `renders/` (file name containing `delivery`, then `sound`, then non-draft).

| Film directory | Title | One line |
|---|---|---|
| (none yet: the team adds a row for each film that reaches sign-off) |
