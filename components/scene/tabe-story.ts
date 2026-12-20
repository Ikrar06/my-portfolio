import { sceneTiming } from '@/lib/motion/tokens'
import { at, headingOn, pointOn, type Curve } from '@/lib/scene/curve'
import { move, n, popped, rounded, size, turn, type Parts } from '@/lib/scene/draw'
import { along, bob, easeExit, easeOut, give, mix, plop, swing } from '@/lib/scene/shape'

/**
 * The story of Tabe Lontara's scene as a function of time. A citizen talks to
 * a phone; what they said, where they are and a photo come out of it as three
 * things and roll into the agent; the complaint is sent and gets its tracking
 * number; the agent does its steps one after another, picking the category,
 * finding the ward, checking for the same case nearby and suggesting how
 * urgent it is; an officer checks it and forwards it, and it stops as a draft
 * on Lontara+. Then the drawing gives way to two real screens of the app,
 * which is where every round ends and where the scene stands when nothing may
 * move. Nothing here touches the page.
 */
export const VIEW = { w: 300, h: 360 } as const
export const PHONE = at(64, 96)
/** What came out of the phone, in this order: the voice, the place, the photo. */
export const INPUTS = [at(124, 96), at(178, 96), at(232, 96)] as const
export const CORE = at(124, 214)
/** The agent's steps, in the order it does them, as a list beside it. */
export const STEPS = 4
export const STEP_AT = (step: number) => at(180, 186 + step * 20)
export const OFFICER = at(100, 306)
export const LONTARA = at(228, 306)
/** Lines of the draft on Lontara+. */
export const DRAFT_LINES = 3

/** How far from the middle of an input, the core, the officer's screen and the draft their tracks begin and end. */
const EDGE = { input: 20, core: 28, officer: { top: 23, side: 40 }, draft: 25 }
export const TRACKS_IN: readonly Curve[] = INPUTS.map((input) => [at(input.x, input.y + EDGE.input), at(input.x, input.y + 56), at(CORE.x, CORE.y - 66), at(CORE.x, CORE.y - EDGE.core)])
export const TRACK_OUT: Curve = [at(CORE.x, CORE.y + EDGE.core), at(CORE.x, CORE.y + 48), at(OFFICER.x, OFFICER.y - 48), at(OFFICER.x, OFFICER.y - EDGE.officer.top)]
export const TRACK_SEND: Curve = [at(OFFICER.x + EDGE.officer.side, OFFICER.y), at(OFFICER.x + 62, OFFICER.y), at(LONTARA.x - 46, LONTARA.y), at(LONTARA.x - EDGE.draft, LONTARA.y)]

const { rest, recede } = sceneTiming

/** Seconds from the start of a round. */
const PHONE_AT = 0.15
const TALK = { from: 0.45, to: 2.1, ramp: 0.25 }
const OUT_OF_PHONE = { first: 0.7, each: 0.3, lasts: 0.5 }
const CORE_AT = 1.7
const MAP = 1.9
/** The complaint is sent, and the citizen has a tracking number. */
export const SENT = 2.3
const ROLL = 0.7
const READ = { first: 2.5, each: 0.25 }
const STEP = { first: READ.first + READ.each * 2 + ROLL + 0.25, each: 0.35 }
const HANDED = STEP.first + STEP.each * STEPS
const CHECKED = HANDED + ROLL + 0.25
const FORWARDED = CHECKED + 0.25
const DRAFTED = FORWARDED + ROLL
const SWAP = { leave: DRAFTED + 0.9, lasts: 0.35 }
/** The two screens, the one behind first. */
const SHOTS = [SWAP.leave + 0.2, SWAP.leave + 0.35] as const
/** The screens are what the round was for, so they are looked at a little longer than the engine's rest. */
const LOOK = 1.4
const END = SHOTS[1] + sceneTiming.plop

export const ROUND = END + LOOK + rest + recede
/** A moment in the rest: the two real screens. */
export const STILL = END + (LOOK + rest) / 2

/** When what came out of the phone sets off for the agent, and when it gets there. */
export const read = (input: number) => ({ leaves: READ.first + input * READ.each, arrives: READ.first + input * READ.each + ROLL })
/** When the agent has done a step. */
export const done = (step: number) => STEP.first + step * STEP.each
/** When the complaint reaches the officer, is checked, and reaches Lontara+. */
export const handed = { leaves: HANDED, arrives: HANDED + ROLL, checked: CHECKED }
export const forwarded = { leaves: FORWARDED, arrives: DRAFTED }

/** Where each of the two screens stands, as shares of the scene: behind and to the left, then in front and to the right. */
export const SHOT_PLACES = [
  { x: 0.36, y: 0.5, turn: -5 },
  { x: 0.63, y: 0.52, turn: 4 },
] as const

/** A ball on its way down a track: born where it starts, stretched by its speed, gone into where it ends. */
function rolling(parts: Parts, name: string, track: Curve, t: number, leaves: number) {
  const share = along(t, leaves, ROLL)
  const born = plop(t, leaves - 0.25, 0.25)
  const gone = along(t, leaves + ROLL - 0.08, 0.12)
  const place = pointOn(track, swing(share))
  const stretch = 0.2 * Math.sin(Math.PI * share)
  parts[`trail-${name}`] = { dash: Math.round((1 - swing(share)) * 1000) / 1000 }
  parts[`ball-${name}`] = { transform: `${move(place.x, place.y)} ${size(born * (1 - gone))}`, opacity: popped(born) * (1 - gone) }
  parts[`ball-body-${name}`] = { transform: `${turn(headingOn(track, swing(share)) - 90)} ${size(1 / (1 + stretch), 1 + stretch)}` }
}

/** How much the citizen is talking: nothing, rising to all of it, and back down once they have said it. */
const talking = (t: number) => easeOut(along(t, TALK.from, TALK.ramp)) * (1 - easeExit(along(t, TALK.to - TALK.ramp, TALK.ramp)))

/**
 * Everything the scene writes at `time` seconds. Even the drifting is told by
 * the time within the round, so every round is the same one; the seam between
 * two falls while the stage is faded out.
 */
export function partsAt(time: number): Parts {
  const t = time % ROUND
  const leaving = easeExit(along(t, SWAP.leave, SWAP.lasts))
  const talk = talking(t)
  // The agent gives a little every time something reaches it and every time it finishes a step, and leans in as it works.
  const caught = INPUTS.filter((_, input) => t >= read(input).arrives).length
  const stirred = INPUTS.reduce((sum, _, input) => sum + give(t, read(input).arrives), 0) + Array.from({ length: STEPS }, (_, step) => give(t, done(step))).reduce((sum, value) => sum + value, 0) + give(t, handed.leaves)
  const core = plop(t, CORE_AT) * (0.84 + 0.05 * caught + 0.12 * stirred)
  const phone = plop(t, PHONE_AT)
  const sent = give(t, SENT)
  const officer = plop(t, CORE_AT + 0.25)
  const draft = plop(t, CORE_AT + 0.38)
  const parts: Parts = {
    stage: { opacity: easeOut(along(t, 0, 0.25)) * (1 - easeExit(along(t, ROUND - recede, recede - 0.05))) },
    // The drawing draws back a little as it goes, and the screens come forward into its place.
    diagram: { transform: `scale(${n(1 - 0.06 * leaving)})`, opacity: 1 - leaving },
    phone: { transform: `${move(PHONE.x, PHONE.y + bob(t, sceneTiming.bob.near, 3.1) * talk)} ${size(phone * (1 + sent * 0.05), phone * (1 - sent * 0.07))}`, opacity: popped(phone) },
    'name-phone': { transform: `translate(-50%, ${n(-6 * (1 - easeOut(along(t, PHONE_AT + 0.25, 0.3))))}px)`, opacity: easeOut(along(t, PHONE_AT + 0.25, 0.3)) },
    // The ring of a phone that is listening.
    listening: { transform: size(1 + 0.12 * talk * (0.5 + 0.5 * Math.sin(2 * Math.PI * t * 1.6))), opacity: talk },
    // The tracking number, given the moment the complaint is sent.
    code: (() => {
      const there = plop(t, SENT + 0.05)
      return { transform: `translate(-50%, 0px) scale(${n(there)})`, opacity: popped(there) }
    })(),
    core: { transform: `${move(CORE.x, CORE.y)} ${size(core)}`, opacity: popped(core) },
    'name-core': { opacity: easeOut(along(t, CORE_AT + 0.25, 0.3)) },
    // The tracks are laid once the agent is in its place.
    map: { opacity: easeOut(along(t, MAP, 0.4)) },
    officer: { transform: `${move(OFFICER.x, OFFICER.y)} ${size(officer * (1 + give(t, handed.arrives) * 0.08), officer * (1 - give(t, handed.arrives) * 0.1))}`, opacity: popped(officer) },
    'officer-lit': { opacity: easeOut(along(t, handed.arrives, 0.25)) },
    // The officer has looked at it.
    check: { transform: `translate(${n(OFFICER.x + 24)}px, ${n(OFFICER.y - 14)}px) ${size(plop(t, handed.checked))}`, opacity: popped(plop(t, handed.checked)) },
    'name-officer': { transform: `translate(-50%, ${n(6 * (1 - easeOut(along(t, CORE_AT + 0.5, 0.3))))}px)`, opacity: easeOut(along(t, CORE_AT + 0.5, 0.3)) },
    draft: { transform: `${move(LONTARA.x, LONTARA.y)} ${size(draft * (1 + give(t, forwarded.arrives) * 0.08), draft * (1 - give(t, forwarded.arrives) * 0.1))}`, opacity: popped(draft) },
    'draft-lit': { opacity: easeOut(along(t, forwarded.arrives, 0.25)) },
    'name-draft': { transform: `translate(-50%, ${n(6 * (1 - easeOut(along(t, CORE_AT + 0.6, 0.3))))}px)`, opacity: easeOut(along(t, CORE_AT + 0.6, 0.3)) },
  }

  // The voice on the phone's screen: four bars that rise and fall out of step while the citizen talks.
  for (let bar = 0; bar < 4; bar += 1) {
    const wave = Math.abs(Math.sin(2 * Math.PI * (t * (1.7 + bar * 0.35) + bar / 5)))
    parts[`bar-${bar}`] = { transform: `translate(${(bar - 1.5) * 9}px, 0px) scale(1, ${n(0.3 + 0.7 * wave * talk)})` }
  }

  INPUTS.forEach((input, index) => {
    const starts = OUT_OF_PHONE.first + index * OUT_OF_PHONE.each
    const stands = plop(t, starts, OUT_OF_PHONE.lasts)
    const out = easeOut(along(t, starts, OUT_OF_PHONE.lasts))
    const { leaves } = read(index)
    const sent = give(t, leaves)
    // Each drifts on its own, out of step with the others, and lets go of its ball with a small kick.
    const drift = bob(t, sceneTiming.bob.near, 2.4 + index * 0.6, index / 3)
    parts[`input-${index}`] = { transform: `${move(mix(PHONE.x, input.x, out), mix(PHONE.y, input.y, out) + drift * out)} ${size(stands * (1 + sent * 0.06), stands * (1 - sent * 0.08))}`, opacity: popped(stands) }
    rolling(parts, `in-${index}`, TRACKS_IN[index], t, leaves)
  })

  // The list of steps comes in with the agent, one row after another, every row dim until its step is done.
  for (let step = 0; step < STEPS; step += 1) {
    const listed = easeOut(along(t, CORE_AT + 0.3 + step * 0.08, 0.3))
    const lit = plop(t, done(step), 0.4)
    parts[`pip-${step}`] = { opacity: listed }
    parts[`step-${step}`] = { transform: size(lit), opacity: popped(lit) }
    parts[`name-step-${step}`] = { opacity: listed * (0.4 + 0.6 * easeOut(along(t, done(step), 0.25))) }
  }

  for (let line = 0; line < DRAFT_LINES; line += 1) parts[`draft-line-${line}`] = { transform: `scaleX(${n(swing(along(t, forwarded.arrives + 0.15 + line * 0.15, 0.25)))})` }

  rolling(parts, 'out', TRACK_OUT, t, handed.leaves)
  rolling(parts, 'send', TRACK_SEND, t, forwarded.leaves)

  SHOT_PLACES.forEach((place, index) => {
    const there = plop(t, SHOTS[index])
    const drift = bob(t, sceneTiming.bob.far, 4.2 + index * 0.9, index / 2)
    parts[`shot-${index}`] = { transform: `translate(-50%, calc(-50% + ${n(drift)}px)) rotate(${place.turn}deg) scale(${n(0.9 + 0.1 * there)})`, opacity: popped(there) }
  })
  return rounded(parts)
}
