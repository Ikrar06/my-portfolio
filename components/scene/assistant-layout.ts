import { ASK_AT, FORK, GATE, NODE, STATIONS, VIEW, type Pose } from '@/components/scene/assistant-pose'
import { move, n, popped, px, rounded, size, turn, type Part } from '@/lib/scene/draw'
import { clamp, mix } from '@/lib/scene/shape'

/**
 * Where every part of the assistant's scene is for a pose, as the values that
 * are written on it. The component renders with these and the engine rewrites
 * them, so what the server sends is exactly one moment of the story.
 */
/** Inside their station, from its middle. */
export const TEETH = [-28, -23, -18, 18, 23, 28] as const
export const CHECK = { keyword: [24, -13], guard: [17, -17], output: [17, -17] } as const
export const DOCS = { from: 34, slots: [0, 17, 34], turns: [-10, 0, 10] } as const
/** Which page ends where when they are ranked again, and which of them is picked. */
const RANKED = [1, 0, 2] as const
export const PICKED = 1
export const GATE_HALF = 15
/** Where the stamp stands while the camera is close, in hundredths of the frame's width from its place. */
const STAMP_FAR = [-19, -28] as const
/** And how much larger it is there. */
const STAMP_CLOSE = 1.5

function docs({ fan, swap, pick, eat }: Pose['docs'], sway: number): Record<string, Part> {
  const out: Record<string, Part> = {}
  DOCS.slots.forEach((slot, index) => {
    const picked = index === PICKED
    const to = DOCS.slots[RANKED[index]]
    // The two that trade places go round each other, one over and one under.
    const round = index === 2 ? 0 : Math.sin(Math.PI * swap) * (index === 0 ? -9 : 9)
    const eaten = picked ? eat : 0
    const x = mix(mix(slot, to, swap) * Math.min(1, fan), -DOCS.from, eaten)
    const tilt = mix(DOCS.turns[index], DOCS.turns[RANKED[index]], swap) * (picked ? 1 - pick : 1) + sway * (index % 2 ? -1 : 1)
    const grown = fan * (picked ? 1 + 0.2 * pick : 1) * (1 - 0.8 * eaten)
    out[`doc-${index}`] = { transform: `${move(x, round - (picked ? 3 * pick * (1 - eaten) : 0))} ${turn(tilt)} ${size(grown)}`, opacity: popped(fan) * (1 - eaten * eaten) }
  })
  out['doc-lit'] = { opacity: pick }
  return out
}

/** How much of each question is typed, and whether the caret stands at the end of it. */
export type Typed = Record<Pose['round'], number> & { caret: boolean }

/** Every part by name, and how far the questions are typed. */
export function layout(pose: Pose): { parts: Record<string, Part>; typed: Typed } {
  const { ball, cam, idle, gate, stamp } = pose
  const normal = ((GATE.turn - 90) * Math.PI) / 180
  const parts: Record<string, Part> = {
    stage: { opacity: pose.stage },
    world: { transform: `${move(cam.x, cam.y)} scale(${Math.round(cam.z * 1000) / 1000})` },
    guard: { transform: move(NODE.guard.x + pose.guardShake, NODE.guard.y) },
    gate: {
      transform: `${move(GATE.at.x + Math.cos(normal) * gate.shake, GATE.at.y + Math.sin(normal) * gate.shake)} ${turn(GATE.turn)} ${move(-GATE_HALF, 0)} ${turn(-80 * gate.open)} ${move(GATE_HALF, 0)}`,
    },
    tag: { transform: `${move(NODE.intent.x + 24, NODE.intent.y - idle.sway * 0.4)} ${size(pose.tag.size)}`, opacity: popped(pose.tag.size) * pose.tag.seen },
    lever: { transform: `${move(FORK.x, FORK.y)} ${turn(mix(-55, 0, pose.lever))}` },
    scan: { transform: move(NODE.output.x + pose.scan.x * 13, NODE.output.y), opacity: pose.scan.seen },
    tray: { transform: `${move(NODE.tray.x, NODE.tray.y + pose.tray * 3)} ${size(1 + pose.tray * 0.06, 1 - pose.tray * 0.12)}` },
    ball: { transform: `${move(ball.x, ball.y + idle.ball * 0.6)} ${size(ball.size)}`, opacity: popped(ball.size) },
    'ball-body': { transform: `${turn(ball.turn)} ${size(ball.across, ball.along)}` },
    'ball-eyes': { transform: `${move(ball.look.x, ball.look.y)} ${size(ball.wide, ball.wide * ball.lid)}` },
    strike: { transform: `scaleX(${n(pose.strike)})` },
    reply: { transform: `translate(0, -50%) ${px(0, idle.hud)} scale(${n(pose.reply.size)})`, opacity: popped(pose.reply.size) },
    stamp: {
      transform: `translate(-50%, -50%) translate(${n(STAMP_FAR[0] * stamp.far)}cqw, ${n(STAMP_FAR[1] * stamp.far)}cqw) rotate(-7deg) scale(${n(stamp.size * mix(1, STAMP_CLOSE, stamp.far))})`,
      opacity: stamp.seen,
    },
    ...docs(pose.docs, idle.sway),
  }
  pose.trail.forEach((gone, index) => (parts[`trail-${index}`] = { dash: Math.round((1 - clamp(gone)) * 1000) / 1000 }))
  pose.lit.forEach((lit, index) => (parts[`lit-${index}`] = { opacity: lit }))
  pose.teeth.forEach((tall, index) => (parts[`tooth-${index}`] = { transform: `${move(TEETH[index], 0)} ${size(1, tall)}` }))
  for (const [name, grown] of Object.entries(pose.checks)) {
    const [x, y] = CHECK[name as keyof typeof CHECK]
    parts[`check-${name}`] = { transform: `${move(x, y)} ${size(grown)}`, opacity: popped(grown) }
  }
  for (const round of ['answered', 'stopped'] as const) {
    const on = round === pose.round
    parts[`ask-${round}`] = { transform: `translate(-50%, -50%) ${px(0, idle.hud)} scale(${n(on ? pose.ask.size : 0)})`, opacity: on ? popped(pose.ask.size) : 0 }
    parts[`words-${round}`] = { opacity: pose.ask.words }
  }
  pose.captions.forEach(({ seen, y }, index) => (parts[`caption-${index}`] = { transform: px(0, y), opacity: seen }))
  pose.rows.forEach(({ seen, lit }, index) => (parts[`row-${index}`] = { transform: `translate(${n(10 * (1 - seen))}px, -50%)`, opacity: seen * mix(0.4, 1, lit) }))
  pose.reply.lines.forEach((written, index) => (parts[`line-${index}`] = { transform: `scaleX(${n(written)})` }))
  rounded(parts)
  const typed = (round: Pose['round']) => (round === pose.round ? pose.ask.typed : 0)
  return { parts, typed: { answered: typed('answered'), stopped: typed('stopped'), caret: pose.ask.caret } }
}

/** Places on the frame as percentages, for what is set over the drawing. */
export const PLACE = {
  ask: { left: `${(ASK_AT.x / VIEW.w) * 100}%`, top: `${(ASK_AT.y / VIEW.h) * 100}%` },
  rows: STATIONS.map(({ y }) => `${(y / VIEW.h) * 100}%`),
  outcome: `${(NODE.tray.y / VIEW.h) * 100}%`,
} as const
