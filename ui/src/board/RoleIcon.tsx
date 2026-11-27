/**
 * Role icons: single-colour line drawings (stroke only, currentColor), one per role key, in place of the
 * emoji in team.json. 24×24 grid, 1.6 stroke, round caps — they take the text colour, so both themes work.
 * Inside the team graph's SVG they render as a nested <svg> positioned by x/y/size.
 */
import type { ReactNode } from 'react'

const PATHS: Record<string, ReactNode> = {
  // Motion design: an arc with a sparkle
  motion: (
    <>
      <path d="M3.5 18.5c4-1 7-4 8.5-9" />
      <path d="M17 3.5l1.1 2.4 2.4 1.1-2.4 1.1L17 10.5l-1.1-2.4-2.4-1.1 2.4-1.1z" />
      <path d="M6.5 6.5l.6 1.3 1.3.6-1.3.6-.6 1.3-.6-1.3-1.3-.6 1.3-.6z" />
    </>
  ),
  // Coordination: a clipboard with a tick
  prep: (
    <>
      <rect x="5.5" y="4.5" width="13" height="16" rx="2" />
      <path d="M9 4.5V3.5h6v1" />
      <path d="M8.5 10.5l1.6 1.6 3.2-3.2" />
      <path d="M8.5 16h7" />
    </>
  ),
  // Producer: a briefcase
  producer: (
    <>
      <rect x="3.5" y="7.5" width="17" height="12" rx="2" />
      <path d="M9 7.5V5.8A1.3 1.3 0 0 1 10.3 4.5h3.4A1.3 1.3 0 0 1 15 5.8v1.7" />
      <path d="M3.5 12.5h17" />
    </>
  ),
  // Director: a clapperboard
  director: (
    <>
      <rect x="3.5" y="10" width="17" height="10" rx="1.5" />
      <path d="M3.8 10l1.6-5h14.4l-1.4 5" />
      <path d="M9 5l-1.6 5M13.6 5L12 10M18.2 5l-1.6 5" />
    </>
  ),
  // Material check: a magnifier on a file
  facts: (
    <>
      <path d="M13 20.5H6.5v-17h8l3 3V11" />
      <circle cx="15.5" cy="15.5" r="3" />
      <path d="M17.7 17.7l2.8 2.8" />
    </>
  ),
  // Screenwriter: a written-over page
  script: (
    <>
      <path d="M6.5 3.5h8l3 3v14h-11z" />
      <path d="M9 10h6M9 13.5h6M9 17h4" />
    </>
  ),
  // Voiceover: a microphone
  voice: (
    <>
      <rect x="9" y="3.5" width="6" height="10.5" rx="3" />
      <path d="M6 11.5a6 6 0 0 0 12 0" />
      <path d="M12 17.5v3M9 20.5h6" />
    </>
  ),
  // Composer and sound: a musical note
  music: (
    <>
      <path d="M9 17.5V6l10-2v11.5" />
      <circle cx="6.8" cy="17.5" r="2.3" />
      <circle cx="16.8" cy="15.5" r="2.3" />
    </>
  ),
  // Art: a palette
  art: (
    <>
      <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-1 1.4-2.2-.6-1.2.2-2.3 1.6-2.3h1.8a3.7 3.7 0 0 0 3.7-3.7C20.5 7.3 16.7 3.5 12 3.5z" />
      <circle cx="7.8" cy="11" r="1.1" />
      <circle cx="10.5" cy="7.4" r="1.1" />
      <circle cx="15" cy="7.6" r="1.1" />
    </>
  ),
  // Editor: scissors
  edit: (
    <>
      <circle cx="6.5" cy="17" r="2.5" />
      <circle cx="6.5" cy="7" r="2.5" />
      <path d="M8.6 8.4L20 17M8.6 15.6L20 7" />
    </>
  ),
  // Technical QA: a monitor with a tick
  qa: (
    <>
      <rect x="3.5" y="4.5" width="17" height="12" rx="2" />
      <path d="M8.5 10.5l2.5 2.5 4.5-4.5" />
      <path d="M9 20h6M12 16.5V20" />
    </>
  ),
  // Screening audience: two people
  audience: (
    <>
      <circle cx="9" cy="9" r="2.8" />
      <path d="M3.8 19c.6-3 2.7-4.6 5.2-4.6s4.6 1.6 5.2 4.6" />
      <circle cx="16.5" cy="8.5" r="2.3" />
      <path d="M15.2 13.7c2.4-.3 4.4 1.2 5 4.3" />
    </>
  ),
  // Retrospective: a clock turning back
  retro: (
    <>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
      <path d="M4.5 4.5v4h4" />
      <path d="M12 8v4.5l3 1.8" />
    </>
  ),
  // Review: a magnifier
  reviewer: (
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="M15 15l5 5" />
    </>
  ),
  // The whole product: a layout
  product: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
      <path d="M3.5 9h17M9 9v11.5" />
    </>
  ),
}

/** The moments of a run, drawn the same way as the role icons (sign-off sheet, knowledge base …). */
export const ACTION_ICONS = {
  // Waiting for approval: a person
  wait: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
    </>
  ),
  // Approve: a circle with a tick
  approved: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.5 12.2l2.4 2.4 4.6-4.8" />
    </>
  ),
  // Send back: a folded-back arrow
  bounce: (
    <>
      <path d="M9 14L4 9l5-5" />
      <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
    </>
  ),
  // Sign: a pen
  sign: (
    <>
      <path d="M12 20h8" />
      <path d="M16.5 3.6a2.1 2.1 0 0 1 3 3L7 19.1l-4 .9.9-4L16.5 3.6z" />
    </>
  ),
  // Merge into main: a branch rejoining the trunk
  merge: (
    <>
      <circle cx="18" cy="18" r="2.5" />
      <circle cx="6" cy="6" r="2.5" />
      <path d="M6 21V8.5" />
      <path d="M6 8.5c0 5 4 9.5 9.5 9.5" />
    </>
  ),
  // Knowledge base: an open book
  book: (
    <>
      <path d="M12 6.5c-2-1.6-4.6-2-8-2v13c3.4 0 6 .4 8 2 2-1.6 4.6-2 8-2v-13c-3.4 0-6 .4-8 2z" />
      <path d="M12 6.5v13" />
    </>
  ),} satisfies Record<string, ReactNode>
export type ActionIcon = keyof typeof ACTION_ICONS

const FALLBACK = <circle cx="12" cy="12" r="7.5" />

/** A role's drawing by its key; numbered team members (frontend2, backend1) share their kind's drawing. */
export function rolePaths(role: string | null | undefined): ReactNode {
  return (role && (PATHS[role] || PATHS[role.replace(/\d+$/, '')] || (ACTION_ICONS as Record<string, ReactNode>)[role])) || FALLBACK
}

export function RoleIcon({ role, size = 18, className = '' }: { role: string | null | undefined; size?: number; className?: string }) {
  return (
    <svg
      className={`kt-role-icon ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {rolePaths(role)}
    </svg>
  )
}

/** The same drawing inside another SVG (the team graph), centred on (cx, cy). */
export function RoleGlyph({ role, cx, cy, size = 22, className = '' }: { role: string | null | undefined; cx: number; cy: number; size?: number; className?: string }) {
  return (
    <svg
      className={`kt-role-icon ${className}`.trim()}
      x={cx - size / 2}
      y={cy - size / 2}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {rolePaths(role)}
    </svg>
  )
}
