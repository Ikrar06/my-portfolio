import { ROUNDS, type Count } from '@/components/scene/studies/lockin-password-manager/copy'
import { CARD, DOTS, DRUM, FIELD, GATE, KEY_ENC, KEY_VER, LOCK, SEALED, SECRET, STACK, STORED } from '@/components/scene/studies/lockin-password-manager/layout'
import { sceneTiming } from '@/lib/motion/tokens'
import { headingOn, pointOn, type Curve } from '@/lib/scene/curve'
import { move, n, popped, rounded, size, turn, type Parts } from '@/lib/scene/draw'
import { along, bob, easeExit, easeInOut, easeOut, give, plop, swing } from '@/lib/scene/shape'

/**
 * The story of LockIn's scene as a function of time. In the browser the master
 * password is typed and stretched by PBKDF2, round after round, into two
 * separate keys: the verification key crosses to the server to be checked, the
 * encryption key goes into the lock. A secret rolls out of its vault entry into
 * the lock and comes out the other side as a sealed blob, which is all that
 * crosses to the server. Then logout clears the keys and the typed password from
 * memory, and the server is left holding blobs. Nothing here touches the page.
 */
const { rest, recede } = sceneTiming

/** Seconds from the start of a round. */
const SET = { border: 0.15, field: 0.25, stored: 0.35, gate: 0.5, drum: 0.6, lock: 0.7, card: 0.8, names: 0.9 }
const TYPE = { first: 1.1, each: 0.11 }
const WIRE = { from: 2.05, lasts: 0.35 }
const SPIN = { from: 2.4, lasts: 1.5, turns: 3 }
const KEYS = { born: SPIN.from + SPIN.lasts + 0.05, leave: 4.1, lasts: 0.85 }
const BALL = { born: 5.25, leave: 5.6, lasts: 0.6 }
const SNAP = BALL.leave + BALL.lasts + 0.05
const BLOBBED = { born: SNAP + 0.2, leave: SNAP + 0.35, lasts: 0.9 }
const END = BLOBBED.leave + BLOBBED.lasts + 0.2
/** Everything sealed and stored is looked at a little longer than the engine's rest. */
const LOOK = 1.6
const LOGOUT = END + LOOK
const CLEAR = { from: LOGOUT + 0.15, lasts: 0.45 }

export const LOOP = CLEAR.from + CLEAR.lasts + rest + recede
/** A moment in the look: both keys in place, the secret sealed and stored, before logout. */
export const STILL = END + LOOK / 2

/** The moments the tests hold the story to. */
export const BEATS = {
  spin: SPIN,
  keys: { born: KEYS.born, arrive: KEYS.leave + KEYS.lasts },
  ball: { arrive: BALL.leave + BALL.lasts },
  logout: LOGOUT,
} as const

const plain: Count = (value, done) => `${value}${done ? '+' : ''}`
const fade = (t: number, at: number) => easeOut(along(t, at, 0.3))
/** A name rises a little into its place as it comes. */
const named = (seen: number) => ({ transform: `translate(0px, ${n(5 * (1 - seen))}px)`, opacity: seen })

/** A thing on its way down a curve, tip first: born where it starts, still until it leaves. */
function travel(curve: Curve, t: number, leave: number, lasts: number) {
  const share = swing(along(t, leave, lasts))
  const place = pointOn(curve, share)
  return { place, heading: headingOn(curve, Math.min(share, 0.999)), share }
}

function settingUp(t: number): Parts {
  const drum = plop(t, SET.drum) * (1 + 0.06 * give(t, WIRE.from + WIRE.lasts) - 0.05 * give(t, KEYS.leave))
  const parts: Parts = {
    stage: { opacity: easeOut(along(t, 0, 0.25)) * (1 - easeExit(along(t, LOOP - recede, recede - 0.05))) },
    border: { opacity: easeOut(along(t, SET.border, 0.6)) },
    // The ways are laid once the things they join are standing.
    map: { opacity: easeOut(along(t, SET.card, 0.4)) },
    field: { transform: `${move(FIELD.x, FIELD.y)} ${size(plop(t, SET.field))}`, opacity: popped(plop(t, SET.field)) },
    drum: { transform: `${move(DRUM.x, DRUM.y)} ${size(drum)}`, opacity: popped(drum) },
    gate: { transform: `${move(GATE.x, GATE.y)} ${size(plop(t, SET.gate) * (1 + 0.07 * give(t, BEATS.keys.arrive)))}`, opacity: popped(plop(t, SET.gate)) },
    card: { transform: `${move(CARD.x, CARD.y + bob(t, sceneTiming.bob.near, 3.1))} ${size(plop(t, SET.card) * (1 - 0.06 * give(t, BALL.leave)))}`, opacity: popped(plop(t, SET.card)) },
  }
  STORED.forEach((y, index) => {
    const grown = plop(t, SET.stored + index * 0.1) * (1 - 0.06 * give(t, BLOBBED.leave + BLOBBED.lasts))
    parts[`stored-${index}`] = { transform: `${move(STACK.x, y)} ${size(grown)}`, opacity: popped(grown) }
  })
  const names = ['browser', 'server', 'master', 'pbkdf2', 'aes'] as const
  names.forEach((name, index) => (parts[`name-${name}`] = named(fade(t, SET.names + index * 0.08))))
  return parts
}

function deriving(t: number, cleared: number, write: Count): Parts {
  const parts: Parts = {
    'wire-in': { dash: 1 - easeInOut(along(t, WIRE.from, WIRE.lasts)), opacity: 1 - cleared },
    'drum-lit': { opacity: fade(t, WIRE.from + WIRE.lasts - 0.1) * (1 - cleared) },
    'drum-ring': { transform: turn(360 * SPIN.turns * easeInOut(along(t, SPIN.from, SPIN.lasts))) },
  }
  for (let dot = 0; dot < DOTS; dot += 1) {
    const typed = plop(t, TYPE.first + dot * TYPE.each, 0.3)
    const gone = easeExit(along(t, CLEAR.from + (DOTS - 1 - dot) * 0.03, 0.2))
    parts[`dot-${dot}`] = { transform: size(typed), opacity: popped(typed) * (1 - gone) }
  }
  const counted = plop(t, SPIN.from)
  const share = easeInOut(along(t, SPIN.from + 0.05, SPIN.lasts - 0.1))
  parts.count = { transform: size(counted), opacity: popped(counted) * (1 - cleared) }
  parts['count-text'] = { text: write(Math.round(share * ROUNDS), t >= SPIN.from + SPIN.lasts) }
  return parts
}

function key(name: 'enc' | 'ver', curve: Curve, t: number, cleared: number): Parts {
  const born = plop(t, KEYS.born, 0.35)
  const { place, heading, share } = travel(curve, t, KEYS.leave, KEYS.lasts)
  const grown = born * (1 - cleared)
  // The encryption key turns in the lock as it seals, seen edge on halfway.
  const turned = name === 'enc' ? Math.cos(Math.PI * swing(along(t, SNAP, 0.35))) : 1
  return {
    [`key-${name}`]: { transform: `${move(place.x, place.y)} ${turn(heading)} ${size(grown)}`, opacity: popped(grown) },
    [`key-${name}-body`]: { transform: size(1, turned) },
    [`trail-${name}`]: { dash: 1 - share, opacity: 1 - cleared },
    [`name-${name}`]: named(fade(t, BEATS.keys.arrive + 0.1) * (1 - cleared)),
  }
}

function sealing(t: number, cleared: number): Parts {
  const arrived = BEATS.keys.arrive
  const lock = plop(t, SET.lock) * (1 + 0.07 * give(t, arrived) + 0.09 * give(t, SNAP))
  const closed = swing(along(t, SNAP, 0.18))
  const lit = fade(t, arrived) * (1 - cleared)
  return {
    lock: { transform: `${move(LOCK.x, LOCK.y)} ${size(lock)}`, opacity: popped(lock) },
    'lock-lit': { opacity: lit },
    shackle: { transform: `translate(0px, ${n(-9 * (1 - closed))}px)` },
    'shackle-lit': { transform: `translate(0px, ${n(-9 * (1 - closed))}px)` },
    'gate-lit': { opacity: fade(t, arrived) * (1 - cleared) },
    badge: { transform: size(plop(t, arrived + 0.15) * (1 - cleared)), opacity: popped(plop(t, arrived + 0.15) * (1 - cleared)) },
  }
}

/** The secret: born out of its vault entry, rolling into the lock, and gone into it. */
function secret(t: number): Parts {
  const born = plop(t, BALL.born, 0.35)
  const p = along(t, BALL.leave, BALL.lasts)
  const { place, heading } = travel(SECRET, t, BALL.leave, BALL.lasts)
  const gone = along(t, BALL.leave + BALL.lasts - 0.08, 0.14)
  const stretch = 0.2 * Math.sin(Math.PI * p)
  const waiting = p === 0 ? bob(t, sceneTiming.bob.near, 1.4) : 0
  const grown = born * (1 - gone)
  return {
    ball: { transform: `${move(place.x, place.y + waiting)} ${size(grown)}`, opacity: popped(born) * (1 - gone) },
    'ball-body': { transform: `${turn(p > 0 ? heading - 90 : 0)} ${size(1 / (1 + stretch), 1 + stretch)}` },
    'trail-secret': { dash: 1 - swing(p), opacity: 1 - fade(t, BALL.leave + BALL.lasts + 0.1) },
  }
}

/** The sealed blob: out of the bottom of the lock, across the line, onto the stack, where it stays. */
function sealed(t: number, cleared: number): Parts {
  const born = plop(t, BLOBBED.born, 0.35)
  const { place, share } = travel(SEALED, t, BLOBBED.leave, BLOBBED.lasts)
  const landed = give(t, BLOBBED.leave + BLOBBED.lasts)
  const stretch = 0.16 * Math.sin(Math.PI * share)
  return {
    blob: { transform: `${move(place.x, place.y)} ${size(born * (1 + stretch * 0.4 + landed * 0.08), born * (1 - stretch * 0.3 - landed * 0.12))}`, opacity: popped(born) },
    'trail-blob': { dash: 1 - share, opacity: 1 - cleared },
  }
}

/** Everything the scene writes at `t` seconds; `write` writes the count of rounds in the visitor's language. */
export function partsAt(time: number, write: Count = plain): Parts {
  const t = time % LOOP
  const cleared = easeExit(along(t, CLEAR.from, CLEAR.lasts))
  const logout = plop(t, LOGOUT)
  return rounded({
    ...settingUp(t),
    ...deriving(t, cleared, write),
    ...key('enc', KEY_ENC, t, cleared),
    ...key('ver', KEY_VER, t, cleared),
    ...sealing(t, cleared),
    ...secret(t),
    ...sealed(t, cleared),
    logout: { transform: size(logout), opacity: popped(logout) },
  })
}

