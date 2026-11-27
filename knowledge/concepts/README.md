---
title: "Creative routes: angle, point of view, hook, payoff"
date: 2026-11-01T11:02:46+08:00
lastmod: 2026-11-02T01:00:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# Creative routes (the layer before L0)

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version. Reason: the test film and the two HyperFrames sample films were "one set of lines, one storyline, one set of lead-in and payoff"; the user pointed out that a real video team does not work with something fixed; v1.0 turned only the form into an option and lacked the layer of "creative route" |
| v0.2 | 2026-11-02 | Angles are no longer a fixed three: before proposing routes, the Director chooses 2-4 by the brief and the portfolio and writes `docs/1.2-angles.json`, one lane per angle (section 8: how many, how to choose, how to write the prompt, and the default prompts for 10 angles); the angle table in section 3 gets an `id` |

## 1. Why this layer exists

Given the same brief, a real video team first proposes 2-3 **creative routes** for the client to choose from, each with a different idea, angle in, opening, progression and ending; only after a route is chosen do they write the script and fix the form and picture. 1.2 of Video-DLC v1.0 proposed only "forms", and the result was that the three form candidates told the same story (the demo succeeds -> asked -> cannot answer -> three things -> evaluation -> ask you), changing only the way it advances.

A creative route = **angle x point of view x hook x progression x payoff x tone**, paired with one form card. The form is the carrier of the route, not the route itself.

## 2. How to keep coming up with the same route every time

1. **Make routes independently**: the Director first chooses 2-4 "angles" by the brief and the portfolio (`docs/1.2-angles.json`, section 8), and gives each angle to an agent with a clean context to make routes (2 each); they cannot see each other, and **do not read the scripts and pictures of earlier films**. They are given only the brief, the red lines, the form router and this file.
2. **Name what to avoid**: the prompt for every agent states the angles, hooks and payoffs already used in the portfolio (`../portfolio.md`), and requires them to avoid them or offer a new cut.
3. **Difference matrix**: after the Director collects the routes, a matrix is made; any two selected routes differ in at least three of the five items "angle, form, point of view, hook type, payoff type"; if not, send them back to be made again.
4. **A person chooses the route**: what G0 chooses is the route (including the form), not only the form.

## 3. Angles (where this film cuts in from)

| id | Angle | One line | Suits | Common mistake |
|---|---|---|---|---|
| `self-reflect` | Lived reflection | A person goes through something and works it out | Culture, values | Series 1 used it many times; it easily turns into preaching |
| `misdirect` | Misdirection and reversal | First make the audience believe one thing, then turn it over | Correcting a common misunderstanding | The reversal is guessed too early; the reversal relies on switching concepts |
| `analogy` | Analogy and fable | Tell it through a familiar world and let the audience map it back | Abstract concepts, newcomers | The analogy is too common; the mapping needs explaining to be understood |
| `presence` | Audience presence | The film asks the people in the room directly and asks them to judge | Training openings, interaction | In a recorded film, the room does not cooperate |
| `object-pov` | Object point of view | A non-human thing (an agent, a log, a version number, a curve) is the protagonist | Technical subjects | Over-personification; it becomes an inner monologue |
| `ending-first` | Ending first | Give the result first (an incident report, day 30 after launch), then go back | Retrospectives, warnings | A feeling of intimidation |
| `data-reveal` | Data reveal | One number or one curve carries the point | Reports, factual films | A number without sourcing cannot be used |
| `contrast` | Contrast | Two ways of doing the same thing side by side | Promoting a new process | Said too fully, it steals from the presenter |
| `backstage` | Process reveal (behind the scenes) | Take the audience behind the scenes they normally cannot see | Platforms, engineering | Too much information |
| `time-lapse` | Time compression | A day, a year, ten versions fast-forwarded | Evolution, accumulation | The pace stays flat throughout |

The `id` is used in `docs/1.2-angles.json` and in the node name and file name of the lane that makes routes (`route-<id>`, `docs/1.2-routes/route-<id>.md`). An angle not in the library can be started new; write the `id` as `[a-z-]{2,14}`, and add it to this table once it has been used in two films and has worked well.

## 4. Point of view (whose side the audience stands beside)

The audience themselves; a character (first person / third person); between two characters; an object or a system; an interface (the screen is the stage); the data itself; a narrator looking on.

## 5. Hook (the first 5 seconds)

| Type | How to write | Note |
|---|---|---|
| Misdirection | First give a picture that looks perfect | Plant the foreshadowing of the reversal before the 1/3 mark |
| Suspense | Give the result without the cause (one error line, a red dot) | The result must be specific |
| Counter-intuitive number | One number that runs against intuition | It must have sourcing (1.4) |
| Direct question | The screen asks the audience a question they can answer on the spot | The question must be one that some people get wrong |
| Ending first | Show the last scene first | |
| Familiar picture | Something the audience sees every day, placed in an unusual position | |
| Sound first | A black screen with only one sound (an alert tone, typing) | The venue must play the sound out loud |
| Cold open | Drop straight into the middle of an event | Series 1 used it many times |

A hard rule of the library (item 1 of the general arrangement techniques in `../forms/_router.md`): give the protagonist or the question within 2 seconds, and do not make a logo opening.

## 6. Payoff (how to close and how to hand off)

| Type | How to write | Handoff interface |
|---|---|---|
| Echo the opening | The opening picture appears again, but changed in one place | The presenter starts by pointing at that place |
| Reveal | The answer to the riddle is told only at the end | The presenter goes on from the answer |
| Second reversal | The audience thinks they understand, and at the end it turns once more | |
| Open question | Stop on a question | Series 1 and the test film used it many times; used alone it needs a more specific design |
| Call to action | Give an action that can be done right now | The presenter leads the first step |
| Live interface | The last frame of the film is the presenter's first slide / first question | The strongest handoff |
| Leave blank | Give no conclusion, leave one picture | The presenter's first sentence needs to be strong |

## 7. How to write a route card (the output of 1.2)

For each route write: the route name and a one-line idea (one short sentence, <= 12 words); angle; form card short name; point of view; tone (3 words); hook (what is seen and heard in the first 5 seconds, written as a picture) and hook type; progression (3-5 beats); turning point (which second, by what); payoff and payoff type, handoff interface; samples of the first and last line in the film; length, materials and production difficulties; risks; the difference from the routes already in the portfolio.

## 8. Choosing angles: how many, how to choose, how to write the prompt

Before making routes, the Director first decides which angles to use this time and writes `docs/1.2-angles.json`; the team opens one route-making node per angle according to it, and each lane gets only the `prompt` of its own angle. Format:

```json
{"angles": [{"id": "misdirect", "name": "Misdirection and reversal", "prompt": "<a paragraph: the angle instruction for this lane>", "why": "why it is used this time"}]}
```

### 1. How many

| Situation | How many | Reason |
|---|---|---|
| Default | 3 | 2 routes per lane; choose 2-3 of the 6 to go into G0; the difference matrix can be spread out |
| A film of 30 seconds or less; the brief already names the route or form | 2 | The film is short and few ideas fit; each extra lane costs one more node (budget per lane 15 minutes, 45 tool calls) |
| A wide brief, several kinds of audience, a person should have more choice | 4 | The upper limit: more than that and the person at G0 cannot take it in, and the difference matrix would only pick similar ones |

### 2. How to choose

1. **Exclude by the brief**: for a muted loop or a film shown without a presenter to follow it, do not choose audience presence; if `docs/0-prep.md` and the brief have no numbers with sourcing, do not choose data reveal; if there is no real interface that can be recorded, use process reveal with care (it can only be a mock-up); for a film of 30 seconds or less, time compression and contrast have room for only one segment.
2. **Avoid by the portfolio**: read the "Direction register" of `../portfolio.md`. Do not choose the angles used by the two most recent films; do not choose an angle that already appears 2 or more times in the register, unless the brief names it (look it up in the register: it is empty until the team registers films); the hooks and payoffs that appear repeatedly in the portfolio (cold open, closing only on one open question) are written into the `prompt` of every lane as something to avoid.
3. **Spread the chosen ones apart**: the angles should be able to grow into different form groups and hook types (for example one relying on a reversal, one on an analogy, one on the audience answering on the spot). If two angles can land only on the same form, keep only one. Two similar angles can be merged into one lane and the two routes go one each (example: "audience presence / object point of view").
4. **Write `why`**: one or two sentences, saying why it is used this time, against the audience, occasion and materials in the brief; what is avoided is also written here, and the G0 materials will cite it.

### 3. How to write the `prompt`

- One paragraph, only about the angle: how to cut in, what reaction the audience has at which moment, the mistake this angle most easily makes (the last column of section 3), and what to avoid this time. It does not think of routes for that lane and writes no lines.
- That lane can see only the brief, `docs/0-prep.md`, the red lines and this paragraph. The general part (what to read and not read, make 2 routes, route card section 7, red lines, which file to write to) is given by the task template of the route-making node in the team file, and is not repeated in the `prompt`.
- Below are the default prompts of the 10 angles; once chosen, take them as the base and add one or two sentences for this brief (what this audience assumes, which one in the portfolio to avoid).

| id | Default prompt |
|---|---|
| `self-reflect` | Let a specific person go through something; progression comes from what he did and what he saw, and the moment he works it out needs evidence on the picture, not an inner monologue arguing the point. Do not write the line "put on the spot -> inner monologue -> 'not A, but B' golden line"; do not end on a golden line. |
| `misdirect` | Start by making the audience believe one thing first, then turn it over; at some moment the audience should realize "I thought so too just now". Every step before the reversal must stand up to a second look (plant the foreshadowing before the 1/3 mark); the reversal relies on facts, not on switching concepts; do not let the reversal be guessed in the first 5 seconds. |
| `analogy` | Tell this matter through a world the audience knows and that is unrelated to the subject of this film (an industry, a profession, everyday objects, a personified character) and let the audience map it back themselves; the analogy must be understood at a glance, and the moment of mapping must be precise; do not use an analogy that is too common and will be anticipated, or one that needs explaining to be understood. |
| `presence` | The audience is the protagonist: the film asks the room directly and asks them to judge or take part; the question must be answerable on the spot and some people will get it wrong; the answer is revealed in the film, or handed to the presenter to continue (write the live interface clearly). The film must still be able to go on when the room does not cooperate. |
| `object-pov` | Let a non-human thing be the point of view (a system, a log, a version number, a curve, an object); progression comes from what happens to it and from data, not from reflection; do not personify it into a character that speaks and has thoughts, and write no inner monologue. |
| `ending-first` | Give the result first (an incident report, a screenshot from day 30 after launch, the last frame), then go back and tell how it got there; the result must be specific enough to see clearly, and every step of the going back points to that result; do not advance by intimidation. |
| `data-reveal` | Bring the point out with one number or one curve: let the audience guess first, or give the intuition first, then the number; follow every number with a line "this means". Use only numbers that have sourcing in `docs/1.4-material-and-claims.md`; if they are not there, change the angle, and do not make them up. |
| `contrast` | Two ways of doing the same thing side by side (the same task, the same period, the same person); the difference is seen on the picture and is not said by the narration; both sides must be believable, and do not turn one side into a joke; compare only one thing, and leave the thorough explanation to the presenter. |
| `backstage` | Take the audience behind the scenes they normally cannot see (which steps a request passes through, how a version goes live); pick only 3-5 steps, and make each step clear in one picture; set the information density by "can be seen clearly", not by "told completely". |
| `time-lapse` | Compress a day, a year or ten versions into a few dozen seconds, advancing by the change inside repetition (the same picture, changing one place each time); there should be one change of speed or a pause in the middle of the pace, so it does not stay flat; end on the frame with the biggest change. |
