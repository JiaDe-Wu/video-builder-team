/**
 * The app bar: the app's name. The app has one view (the team's board), so there are no tabs; each control of the board
 * (the run, Replay, New requirement …) sits in the row below.
 */

export const APP_CSS = `
.kt-app { display: flex; flex-direction: column; min-height: 100%; color: var(--text); font-family: var(--font-body, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif); }
.kt-appbar { display: flex; align-items: center; gap: 6px 18px; flex-wrap: wrap; padding: 12px 20px 10px; border-bottom: 1px solid var(--border); font-size: 14px; }
.kt-appbar h1 { margin: 0; font-size: 14px; font-weight: 700; color: var(--muted); letter-spacing: .04em; white-space: nowrap; }
`

export function AppBar() {
  return (
    <header className="kt-appbar" data-testid="kt-appbar">
      <h1>Video Builder team</h1>
    </header>
  )
}
