/**
 * The board's card kit. Its components keep their own class names and inner layout; how a card is framed is defined
 * here only:
 *
 * - Counter cards (the counters): radius 16, a 1 px border, the glass highlight at the top right, padding 16/18; the cards of a
 *   row are as tall as each other.
 * - Block cards (team graph, lanes, experts strip, knowledge base, checks, events, merge conveyor, sign-off sheet, film and stills …):
 *   radius 16, a 1 px border, no highlight, padding 16/20, one heading style.
 * - Inside a card: cells radius 10, role chips 8, pills round.
 * - Spacing: 12 between the cards of a row, 16 between blocks.
 * - A border says a state and nothing else, always 1 px: green all-green / signed off / merged, magenta waiting for approval, blue running,
 *   red failed. Only a run in progress glows (the root carries `is-live`).
 * - Label 0.93em/650 muted; big number 2.85em/800, tight, tabular; its "of" 1.43em muted. A number is coloured only when
 *   it is itself a state (12/12 all green, 4/12 failing).
 *
 * Sizes are in em. Included last.
 */

const KPI = '.kt-kpi'
const BLOCK = '.kt-card, .kt-experts, .kt-kb, .kt-sign, .kt-start'
const FRAMED = `${KPI}, ${BLOCK}, .kt-graph, .kt-lane`
const HEAD = '.kt-card-head h2, .kt-experts-title, .kt-kb-head b, .kt-sign-head h2'

export const KIT_CSS = `
.kt-root { --kit-r: 16px; --kit-r-cell: 10px; --kit-pad-kpi: 16px 18px; --kit-pad-block: 16px 20px; --kit-gap-row: 12px; --kit-gap-block: 16px;
  --kit-ok: color-mix(in srgb, var(--kt-ok) 55%, var(--border)); --kit-wait: color-mix(in srgb, var(--kt-approve) 55%, var(--border));
  --kit-run: color-mix(in srgb, var(--kt-run) 55%, var(--border)); --kit-bad: color-mix(in srgb, var(--kt-bad) 55%, var(--border)); gap: var(--kit-gap-block); }
${FRAMED} { border-radius: var(--kit-r); border: 1px solid var(--border); }
${KPI}, ${BLOCK} { background-color: var(--card); }
${KPI} { position: relative; overflow: hidden; padding: var(--kit-pad-kpi); }
.kt-kpi::after { content: ''; position: absolute; inset: 0; pointer-events: none; border-radius: inherit;
  background: radial-gradient(90% 70% at 100% 0%, color-mix(in srgb, var(--text) 4%, transparent), transparent 70%); }
${BLOCK} { padding: var(--kit-pad-block); margin: 0; }
.kt-kpis { gap: var(--kit-gap-row); align-items: stretch; }
.kt-kb-chip { border-radius: var(--kit-r-cell); }

.kt-kpi-label { font-size: .93em; font-weight: 650; color: var(--muted); letter-spacing: .04em; }
.kt-kpi-big { font-size: 2.85em; font-weight: 800; letter-spacing: -.03em; line-height: 1.1; font-variant-numeric: tabular-nums; color: var(--text-strong); text-shadow: none; }
.kt-kpi-of { font-weight: 700; letter-spacing: 0; color: var(--muted); }
.kt-kpi-of { font-size: 1.43em; } /* beside the number */
${HEAD} { margin: 0; font-size: 1.1em; font-weight: 700; color: var(--text-strong); letter-spacing: 0; }
.kt-kb-head b { display: inline-flex; align-items: center; gap: 6px; }
.kt-kb-head b .kt-role-icon { color: var(--kt-info); }
.kt-sign-done > .kt-role-icon { vertical-align: -3px; color: var(--kt-ok); }

/* a border says a state */
/* (under .kt-root: a state outranks the frame rules above) */
.kt-root .kt-kpi-tests.is-green, .kt-root .kt-wall.is-green, .kt-root .kt-sign.is-signed { border-color: var(--kit-ok); }
.kt-root .kt-sign:not(.is-signed) { border-color: var(--kit-wait); }
.kt-kpi-tests.is-green .kt-kpi-big { color: var(--kt-ok); }
/* only a run in progress glows */
.kt-root.is-live .kt-kpi-tests.is-green, .kt-root.is-live .kt-wall.is-green { box-shadow: 0 0 34px -12px var(--kt-ok); }
`
