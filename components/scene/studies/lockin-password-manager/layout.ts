import { at, type Curve } from '@/lib/scene/curve'

/**
 * Where everything in LockIn's scene stands, in the drawing's own units. The
 * browser is the upper part of the frame, the server the lower, and a dotted
 * line between them is the edge the master password never crosses.
 */
export const VIEW = { w: 480, h: 432 } as const
/** Nothing is drawn closer to the edge than this. */
export const MARGIN = 24

/** The line between the browser above and the server below. */
export const BORDER = { y: 290, from: MARGIN, to: VIEW.w - MARGIN } as const

/** The master password field, and its masked letters. */
export const FIELD = { ...at(240, 80), w: 164, h: 36 } as const
export const DOTS = 8
export const DOT_GAP = 16

/** Where PBKDF2 stretches the password into keys: a drum with a ring of ticks that turns. */
export const DRUM = { ...at(264, 152), r: 28 } as const
export const TICKS = 10

/** The lock where AES-256-GCM seals the secret, and the vault entry the secret comes from. */
export const LOCK = { ...at(160, 232), w: 46, h: 38 } as const
export const CARD = { ...at(72, 232), w: 46, h: 34 } as const
/** One corner for every box in the drawing. */
export const RADIUS = 10

/** What the server holds: two blobs stored before, and where the new one lands on them. */
export const BLOB = { w: 64, h: 18 } as const
export const STORED = [380, 356] as const
export const STACK = at(LOCK.x, 332)

/** Where the server checks the verification key. */
export const GATE = { ...at(380, 370), w: 56, h: 44 } as const

/** The way the password goes from its field into PBKDF2. */
export const WIRE_IN: Curve = [at(FIELD.x, FIELD.y + FIELD.h / 2), at(FIELD.x, 112), at(DRUM.x, 104), at(DRUM.x, DRUM.y - DRUM.r)]
/** The encryption key, tip first, from PBKDF2 into the side of the lock. */
export const KEY_ENC: Curve = [at(DRUM.x, DRUM.y), at(DRUM.x, 214), at(228, LOCK.y), at(LOCK.x + LOCK.w / 2 + 2, LOCK.y)]
/** The verification key, tip first, from PBKDF2 across the line into the server's gate. */
export const KEY_VER: Curve = [at(DRUM.x, DRUM.y), at(DRUM.x, 226), at(GATE.x, 214), at(GATE.x, GATE.y - GATE.h / 2 - 2)]
/** The secret, out of its vault entry and into the lock. */
export const SECRET: Curve = [at(CARD.x, CARD.y - CARD.h / 2), at(90, 186), at(140, 190), at(LOCK.x, LOCK.y)]
/** The sealed blob, out of the bottom of the lock, across the line and onto the server's stack. */
export const SEALED: Curve = [at(LOCK.x, LOCK.y + LOCK.h / 2 + 8), at(LOCK.x, 286), at(STACK.x, 300), at(STACK.x, STACK.y)]

/** A key drawn tip at its origin and pointing along x: shaft, two teeth, then the bow. */
export const KEY = { shaft: 24, bow: 8, hole: 3 } as const

/** Where each name stands, and on which side of its point it is set. */
export const NAMES = {
  browser: { ...at(BORDER.from, BORDER.y - 10), side: 'above-start' },
  server: { ...at(BORDER.from, BORDER.y + 10), side: 'below-start' },
  master: { ...at(FIELD.x, FIELD.y - FIELD.h / 2 - 8), side: 'above' },
  pbkdf2: { ...at(DRUM.x + DRUM.r + 14, DRUM.y - 16), side: 'after' },
  count: { ...at(DRUM.x + DRUM.r + 14, DRUM.y + 15), side: 'after' },
  aes: { ...at(LOCK.x, LOCK.y - LOCK.h / 2 - 40), side: 'above' },
  enc: { ...at(LOCK.x + 38, LOCK.y + 16), side: 'below-start' },
  ver: { ...at(GATE.x - GATE.w / 2 - 16, GATE.y), side: 'before' },
  logout: { ...at(FIELD.x + FIELD.w / 2 + 12, FIELD.y), side: 'after' },
} as const
export type Name = keyof typeof NAMES
