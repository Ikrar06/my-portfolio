import { at, pointOn, type Curve } from '@/lib/scene/curve'

/**
 * Where everything in agent-hub's scene stands, in the drawing's own units.
 * Up top is your working tree, a line with your files on it; a branch leaves
 * it for the run's own Git worktree, a lane of eight stations below; past the
 * last of them a way leads back up to the repository, the pull request.
 * Nothing comes closer than 24 units (5%) to an edge.
 */
export const VIEW = { w: 480, h: 432 } as const

/** The working tree: a line across the top, and where the run's branch leaves it. */
export const MAIN = { y: 155, from: 36, to: 446 } as const
export const FORK = at(84, MAIN.y)
/** Where the run is born, under the command. */
export const DROP = at(84, 101)
/** The files you are editing: they stand on the working tree and are never touched. */
export const FILE = { w: 24, gap: 7 } as const
export const FILES = [
  { x: 214, h: 30 },
  { x: 246, h: 38 },
  { x: 278, h: 26 },
] as const

/** The Git worktree: a lane with one station for each stage, each a socket that lights when the run has been there. */
export const LANE = { y: 331 } as const
export const STATION = { r: 12, socket: 4.5 } as const
/** Wider between the second and the third, where the gate stands. */
export const STATIONS = [110, 148, 212, 248, 284, 320, 356, 392].map((x) => at(x, LANE.y))
const LAST = STATIONS[STATIONS.length - 1]
export const LANE_PATH = `M${STATIONS[0].x} ${LANE.y}H${LAST.x}`
export const FORK_TRACK: Curve = [FORK, at(FORK.x, LANE.y - 56), at(FORK.x + 6, LANE.y), STATIONS[0]]
/** From the pull request back up to the repository it is opened against. */
export const BACK_TRACK: Curve = [LAST, at(LAST.x + 34, LANE.y), at(440, LANE.y - 70), at(440, MAIN.y)]
export const RING = BACK_TRACK[3]

/**
 * The gate between the second and the third stage: a short post that stands
 * on the lane with a hinge at its top, and an arm that lies level over the
 * lane in front of the run when closed and stands upright when open.
 */
export const GATE = at(STATIONS[2].x - 22, LANE.y)
export const POST = { w: 8, h: 26 } as const
export const HINGE = at(GATE.x, GATE.y - POST.h)
export const ARM = { w: 6, long: 30 } as const
/** It waits in the second station, right against the gate, so it never stands half on a station. */
export const STOP_X = STATIONS[1].x

/** The lock at the mouth of the branch, and where a second run waits behind it. */
export const LOCK = pointOn(FORK_TRACK, 0.34)
export const QUEUE_AT = at(46, MAIN.y)

/** A run, as large as a station, so it sits in one. */
export const RUN_R = 13

/** Where type stands: the row of stage names under the lane, and the button above the gate. */
export const ROWS = { caption: LANE.y + 30, resume: LANE.y - 98 } as const
