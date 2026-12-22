import { AGENT, FIRST, FLOOR, FORM, FRAME, HOME, LAST, LAYERS, LONTARA, MERGE, OFFICER, PHONE, RAIL, SCREEN, SPAN, STEP_AT, STEPS, STOPS } from '@/components/scene/tabe-street'
import { sceneTiming } from '@/lib/motion/tokens'
import { at, type Point } from '@/lib/scene/curve'
import { move, n, popped, rounded, shift, size, turn, type Parts } from '@/lib/scene/draw'
import { along, bob, clamp, easeExit, easeInOut, easeOut, give, mix, plop, swing } from '@/lib/scene/shape'

/**
 * The story of Tabe Lontara's scene as a function of time: one complaint,
 * followed by the camera from the phone it is spoken into to the phone that
 * hears back. It opens on two real screens of the app. The one in front goes
 * on ahead, to the end of the street, and the one behind it stays as the phone
 * at its beginning. A voice comes out of it as a speech
 * bubble, gets its tracking number and hops along. The agent, on its rail,
 * comes down on it four times and each time leaves a badge on it: the
 * category, the ward, the same complaint of a neighbour, how urgent it is. An
 * officer looks at it and checks it, it is written into the form of Lontara+
 * and saved there as a draft, and word of it goes on to the phone at the end
 * of the street, which opens up into the two screens again. So the last
 * picture of a round is the first of the next, and that is where the scene
 * stands when nothing may move. Nothing here touches the page.
 */
export { FRAME, SPAN, STEPS } from '@/components/scene/tabe-street'

/** Seconds the two screens are looked at, at the beginning of a round and at its end. */
export const LOOK = { first: 2.4, last: 2.2 } as const

/** Seconds from the start of a round. One screen comes to stand on the street, the other goes on ahead. */
const STAND = { at: LOOK.first, lasts: 0.65 }
const VOICE = { at: STAND.at + STAND.lasts, out: 0.4, talks: 1 }
/** The complaint is sent, and the citizen has a tracking number: the voice becomes a face. */
export const SENT = VOICE.at + VOICE.talks
const HOP = { step: 0.4, far: 0.44 }
/** From one of the agent's steps to the next, and how long after landing the agent has done it. */
const STEP = { first: SENT + 0.3, each: 0.72, done: 0.1 }
/** When the agent has done a step. */
export const done = (step: number) => STEP.first + step * STEP.each + HOP.step + STEP.done
const HANDED = STEP.first + STEPS * STEP.each
/** When the complaint sets off for the officer, gets there and is checked; and the same for Lontara+. */
export const handed = { leaves: HANDED, arrives: HANDED + HOP.far, checked: HANDED + HOP.far + 0.28 }
export const forwarded = { leaves: handed.checked + 0.34, arrives: handed.checked + 0.34 + HOP.far }
const SAVED = forwarded.arrives + 0.7
/** Word of it goes on to the phone at the end of the street. */
export const reported = { leaves: SAVED, arrives: SAVED + 0.6 }
/** That phone opens up into the two screens. */
const OPEN = { at: reported.arrives + 0.2, lasts: 0.75 }

export const ROUND = OPEN.at + OPEN.lasts + LOOK.last
/** The two real screens, which is how a round begins. */
export const STILL = 0

type Hop = { from: number; to: number; leaves: number; lasts: number }
const HOPS: readonly Hop[] = [
  ...Array.from({ length: STEPS }, (_, step): Hop => ({ from: step === 0 ? HOME : STEP_AT(step - 1), to: STEP_AT(step), leaves: STEP.first + step * STEP.each, lasts: HOP.step })),
  { from: STEP_AT(STEPS - 1), to: OFFICER, leaves: handed.leaves, lasts: HOP.far },
  { from: OFFICER, to: LONTARA, leaves: forwarded.leaves, lasts: HOP.far },
]
/** Every hop is as high as the last, low enough to pass under the agent and the officer's screen. */
const HIGH = 24
const CROUCH = 0.09

type Stance = { x: number; y: number; across: number; tall: number; turn: number; look: number }

/** The complaint at `t`: where its foot is, how it is squashed or stretched, which way it tips and looks. */
function stanceAt(t: number): Stance {
  const hop = HOPS.findLast(({ leaves }) => t >= leaves)
  const next = HOPS.find(({ leaves }) => t < leaves)
  // It gathers itself just before it goes, and gives under the agent's stamp.
  const crouch = next ? 0.12 * swing(along(t, next.leaves - CROUCH, CROUCH)) : 0
  const stamped = Array.from({ length: STEPS }, (_, step) => give(t, done(step))).reduce((sum, value) => sum + value, 0)
  const p = hop ? along(t, hop.leaves, hop.lasts) : 1
  if (!hop || p >= 1) {
    const landed = hop ? give(t, hop.leaves + hop.lasts) * 0.12 : 0
    const flat = landed + crouch + stamped * 0.08
    return { x: hop?.to ?? HOME, y: FLOOR, across: 1 + flat * 0.7, tall: 1 - flat, turn: 0, look: 0 }
  }
  const stretch = 0.12 * Math.abs(1 - 2 * p)
  return { x: mix(hop.from, hop.to, p), y: FLOOR - HIGH * 4 * p * (1 - p), across: 1 - stretch * 0.6, tall: 1 + stretch, turn: mix(7, -5, p), look: Math.sin(Math.PI * p) }
}

/** Word on its way: along an arc from over the form to the top of the phone. */
const WORD = { from: at(LONTARA, FORM.y - FORM.h / 2 - 22), to: at(SPAN + LAST.x, FLOOR - PHONE.h * PHONE.small - 6), high: 34 }
function wordAt(t: number): Point {
  const p = swing(along(t, reported.leaves, reported.arrives - reported.leaves))
  return at(mix(WORD.from.x, WORD.to.x, p), mix(WORD.from.y, WORD.to.y, p) - WORD.high * 4 * p * (1 - p))
}

/** What the camera follows: the complaint until it is saved, then the word that goes on. */
export function travelAt(t: number): { x: number; seen: boolean } {
  if (t >= reported.leaves) return { x: wordAt(t).x, seen: t < reported.arrives }
  return { x: stanceAt(t).x, seen: t > VOICE.at }
}

/** Half the time the camera spreads a movement over, and how often it looks within it. */
const GLIDE = { reach: 0.4, looks: 9 }
/** At first the complaint stands to the right of the middle, beside the phone; the camera has it in the middle a hop later. */
const aside = (t: number) => (HOME - FRAME.w / 2) * (1 - swing(along(t, STEP.first, STEP.each)))

/** Where the left edge of the frame stands. It evens the hops out and never leaves the street. */
export function camAt(t: number): number {
  const looks = Array.from({ length: GLIDE.looks }, (_, look) => {
    const then = t + mix(-GLIDE.reach, GLIDE.reach, look / (GLIDE.looks - 1))
    return Math.min(SPAN, Math.max(0, travelAt(then).x - aside(then) - FRAME.w / 2))
  })
  return looks.reduce((sum, x) => sum + x, 0) / looks.length
}

/** Where each of the two screens stands, as shares of the scene: behind and to the left, then in front and to the right. */
export const SHOT_PLACES = [
  { x: 0.36, y: 0.5, turn: -5 },
  { x: 0.63, y: 0.52, turn: 4 },
] as const

/** The voice: bars that rise and fall while it is spoken. The two in the middle stay, and are its eyes. */
export const BARS = 4
const EYE = { from: 0.32, tall: 0.62 }

function bubble(t: number): Parts {
  const { x, y, across, tall, turn: tips, look } = stanceAt(t)
  // It comes out of the phone and grows into its place beside it.
  const out = easeOut(along(t, VOICE.at, VOICE.out))
  const born = plop(t, VOICE.at)
  // On its last hop it goes into the form, and is what is written there.
  const inked = easeInOut(along(t, forwarded.arrives - 0.28, 0.28))
  const face = easeOut(along(t, SENT - 0.05, 0.25))
  const small = born * (1 - 0.75 * inked)
  const parts: Parts = {
    bubble: { transform: `${move(mix(FIRST.x + 20, x, out), mix(FIRST.y + 20, y, out) - 58 * inked)} ${turn(tips)} ${size(small * across, small * tall)}`, opacity: popped(born) * (1 - easeExit(inked)) },
    face: { transform: move(4 * look, -1.5 * look) },
  }
  const blink = 1 - 0.85 * Math.sin(Math.PI * along(t, handed.arrives + 0.12, 0.16))
  for (let bar = 0; bar < BARS; bar += 1) {
    const eye = bar === 1 || bar === 2
    const wave = EYE.from + (1 - EYE.from) * Math.abs(Math.sin(2 * Math.PI * (t * (1.5 + bar * 0.3) + bar / 5)))
    parts[`bar-${bar}`] = { transform: size(eye ? 1 : 1 - face, mix(wave, eye ? EYE.tall * blink : 0, face)) }
  }
  return parts
}

/** The badge each of the agent's steps leaves on it, and the neighbour's complaint, which hops into it and is one with it from then on. */
function badges(t: number): Parts {
  const parts: Parts = {}
  for (let step = 0; step < STEPS; step += 1) {
    const there = plop(t, done(step), 0.42)
    parts[`mark-${step}`] = { transform: size(there), opacity: popped(there) }
  }
  const joins = along(t, done(MERGE.step) - 0.3, 0.3)
  const x = mix(MERGE.from, STEP_AT(MERGE.step), easeInOut(joins))
  parts.neighbour = { transform: `${move(x, FLOOR - 16 * Math.sin(Math.PI * joins))} ${size(0.8 * (1 - 0.35 * easeExit(joins)))}`, opacity: joins < 1 ? 1 : 0 }
  return parts
}

/** A name fades before the edge of the frame would cut it: whole up to `whole` from the middle, gone at `gone`. */
const SIGHT = { whole: 56, gone: 94 }
const inSight = (x: number, cam: number) => clamp((SIGHT.gone - Math.abs(x - cam - FRAME.w / 2)) / (SIGHT.gone - SIGHT.whole))

/** Where the agent is on its rail, and how far it has come down. */
function agent(t: number, cam: number): Parts {
  const presses = Array.from({ length: STEPS }, (_, step) => easeExit(along(t, done(step) - 0.14, 0.14)) * (1 - easeOut(along(t, done(step) + 0.05, 0.22))))
  const down = Math.max(...presses)
  // It goes on to the next step together with the complaint.
  const x = HOPS.slice(1, STEPS).reduce((sum, hop) => sum + (hop.to - hop.from) * swing(along(t, hop.leaves - 0.02, hop.lasts + 0.06)), STEP_AT(0))
  const y = mix(AGENT.rest, AGENT.press, down)
  const hit = presses.reduce((sum, _, step) => sum + give(t, done(step)), 0)
  return {
    agent: { transform: `${move(x, y)} ${size(1 + hit * 0.05, 1 - hit * 0.06)}` },
    // The arm it hangs on reaches from the rail to its head.
    arm: { transform: `${move(x, RAIL.y)} ${size(1, y - RAIL.y)}` },
    'name-agent': { transform: `translate(calc(${n((x / FRAME.w) * 100)}cqw - 50%), 0px)`, opacity: inSight(x, cam) },
  }
}

/** The street's names, and the pip at each that is lit once the complaint has been dealt with there. */
function stops(t: number, cam: number): Parts {
  const lit = [VOICE.at + VOICE.out, ...Array.from({ length: STEPS }, (_, step) => done(step)), handed.checked, forwarded.arrives]
  return Object.fromEntries(
    STOPS.flatMap(({ name, x }, stop) => {
      const there = plop(t, lit[stop], 0.4)
      return [
        [`lit-${name}`, { transform: size(there), opacity: popped(there) }],
        [`name-${name}`, { opacity: (0.6 + 0.4 * easeOut(along(t, lit[stop], 0.25))) * inSight(x, cam) }],
      ]
    }),
  )
}

function officerAndForm(t: number): Parts {
  const seen = give(t, handed.arrives)
  const kept = give(t, forwarded.arrives - 0.04)
  const checked = plop(t, handed.checked)
  const parts: Parts = {
    officer: { transform: `${move(SCREEN.x, SCREEN.y)} ${size(1 + seen * 0.04, 1 - seen * 0.05)}` },
    'officer-lit': { opacity: easeOut(along(t, handed.arrives, 0.2)) },
    check: { transform: size(checked), opacity: popped(checked) },
    form: { transform: `${move(FORM.x, FORM.y)} ${size(1 + kept * 0.04, 1 - kept * 0.05)}` },
    'draft-lit': { opacity: easeOut(along(t, forwarded.arrives, 0.2)) },
  }
  for (let line = 0; line < FORM.lines; line += 1) parts[`draft-line-${line}`] = { transform: `scaleX(${n(swing(along(t, forwarded.arrives + 0.08 + line * 0.13, 0.22)))})` }
  return parts
}

/** How far the scene has gone from the two screens to the street: 0 at the screens, 1 on the street. */
const onStreet = (t: number) => easeInOut(along(t, STAND.at, STAND.lasts)) * (1 - easeInOut(along(t, OPEN.at, OPEN.lasts)))

/** Just out of the frame, on the way to the end of the street. */
const AHEAD = at(FRAME.w + 60, FIRST.y)

function phones(t: number, cam: number): Parts {
  // The same two screens are the phone at both ends of the street: out of sight in between, they go from one to the other.
  const ends = cam > SPAN / 2
  const share = onStreet(t)
  const heard = ends ? give(t, reported.arrives) : 0
  const parts: Parts = { phones: { transform: shift(((ends ? SPAN - cam : -cam) / FRAME.w) * 100, 0) } }
  SHOT_PLACES.forEach((place, index) => {
    // At first it is the phone being talked to, and the screen in front goes on ahead; at the end that one stands before the other.
    const ahead = index === 1 && !ends
    const slot = ends ? LAST : ahead ? AHEAD : FIRST
    // Each floats a whole number of times in a round, so it is at the end where it was at the start.
    const drift = bob(t, sceneTiming.bob.far, ROUND / (3 - index)) * (1 - share)
    const dx = (share * (slot.x - place.x * FRAME.w) * 100) / FRAME.w
    const dy = (share * (slot.y - place.y * FRAME.h) * 100) / FRAME.w
    const small = mix(1, PHONE.small, share)
    parts[`shot-${index}`] = {
      transform: `translate(calc(-50% + ${n(dx)}cqw), calc(-50% + ${n(dy)}cqw + ${n(drift)}px)) rotate(${n(place.turn * (1 - share))}deg) ${size(small * (1 + heard * 0.04), small * (1 - heard * 0.05))}`,
      opacity: ahead && share === 1 ? 0 : 1,
    }
  })
  return parts
}

/** Everything the scene writes at `time` seconds. */
export function partsAt(time: number): Parts {
  const t = time % ROUND
  const cam = camAt(t)
  const walked = clamp((stanceAt(t).x - HOME) / (LONTARA - HOME))
  const word = wordAt(t)
  const sent = plop(t, reported.leaves - 0.25, 0.3) * (1 - easeExit(along(t, reported.arrives - 0.08, 0.12)))
  const code = plop(t, SENT + 0.05)
  const told = easeExit(along(t, reported.arrives, 0.2))
  return rounded({
    stage: { opacity: 1 },
    // The street is there only while the phone stands on it: the two screens have the card to themselves.
    diagram: { opacity: onStreet(t) },
    sky: { transform: move(-cam * LAYERS.sky.pace, 0) },
    houses: { transform: move(-cam * LAYERS.houses.pace, 0) },
    world: { transform: move(-cam, 0) },
    names: { transform: shift((-cam / FRAME.w) * 100, 0) },
    front: { transform: move(-cam, 0) },
    trail: { dash: Math.round((1 - walked) * 1000) / 1000 },
    ...stops(t, cam),
    ...agent(t, cam),
    ...officerAndForm(t),
    ...phones(t, cam),
    ...badges(t),
    ...bubble(t),
    status: { transform: `${move(word.x, word.y)} ${size(sent)}`, opacity: popped(sent) },
    code: { transform: `translate(-50%, 0px) scale(${n(code * (1 - 0.1 * told))})`, opacity: popped(code) * (1 - told) },
  })
}
