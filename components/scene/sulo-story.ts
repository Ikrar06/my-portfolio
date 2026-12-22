import { sceneTiming } from '@/lib/motion/tokens'
import { at, headingOn, pointOn, type Curve } from '@/lib/scene/curve'
import { move, n, popped, rounded, size, turn, type Parts } from '@/lib/scene/draw'
import { along, bob, easeExit, easeInOut, easeOut, give, mix, plop, swing } from '@/lib/scene/shape'

/**
 * The story of Sulo's scene as a function of time. It opens on the picture of
 * the real thing, the mockup of its case study, which folds up into Sulo's own
 * mark. Over it stands the university, whose name breaks up into three campus
 * sites that stand apart, each with its own things in it; Sulo reads all three
 * into one place, and what it gathered appears in its three forms, a browser
 * extension and two phones; then the mark opens up into the picture again.
 * The end of a round and the beginning of the next are the same picture, so
 * the card is never empty, and that picture is where the scene stands when
 * nothing may move. Nothing here touches the page.
 */
export const VIEW = { w: 480, h: 300 } as const
const COLUMNS = [96, 240, 384] as const
/** The three sites, a little out of line with each other: they were never made to go together. */
export const SITES = [
  { ...at(COLUMNS[0], 60), turn: -5 },
  { ...at(COLUMNS[1], 55), turn: 3 },
  { ...at(COLUMNS[2], 62), turn: -3 },
] as const
export const CORE = at(240, 150)
/** Where the university's name stands, over Sulo, and where the sites come out of. */
export const CAMPUS_AT = at(240, 58)
/** The three forms in the order of their names: browser extension, Android, iPhone. */
export const APPS = COLUMNS.map((x) => at(x, 228))
/** How far from the middle of a site, the core and an app their tracks begin and end. */
const EDGE = { site: 24, core: 26, app: 30 }
export const TRACKS_IN: readonly Curve[] = SITES.map((site) => [at(site.x, site.y + EDGE.site), at(site.x, site.y + 62), at(CORE.x, CORE.y - 70), at(CORE.x, CORE.y - EDGE.core)])
export const TRACKS_OUT: readonly Curve[] = APPS.map((app) => [at(CORE.x, CORE.y + EDGE.core), at(CORE.x, CORE.y + 70), at(app.x, app.y - 70), at(app.x, app.y - EDGE.app)])
/** Lines of a screen, two to an app. */
export const LINES = 2

/** Seconds from the start of a round. The picture is what the round is for, so it stands longest: at the end of one round and on into the next. */
const LOOK = { first: 2.3, last: 1.9 }
/** The picture folds up into the mark, and the mark opens up into the picture. */
export const FOLD = { at: LOOK.first, lasts: 0.55 } as const
/** How small the picture goes, as a share of itself: small enough to go into the eye of the mark. */
const FOLDED = 0.05
export const CAMPUS = { plop: FOLD.at + 0.45, breaks: FOLD.at + 1.4, lasts: 0.25 } as const
const SPREAD = { first: CAMPUS.breaks - 0.05, each: 0.08, lasts: 0.5 }
const STAND = { core: FOLD.at + FOLD.lasts - 0.2, apps: CAMPUS.breaks + 0.2, each: 0.1 }
const NAMES = { sites: CAMPUS.breaks + 0.4, apps: CAMPUS.breaks + 0.4, each: 0.08 }
const MAP = CAMPUS.breaks + 0.4
const ROLL = 0.6
const READ = { first: MAP + 0.55, each: 0.3 }
const SHOW = { first: READ.first + READ.each * 2 + ROLL + 0.2, each: 0.3 }
const SHOWN = SHOW.first + SHOW.each * 2 + ROLL + 0.7
const OPEN = { at: SHOWN, lasts: 0.6 }

export const ROUND = OPEN.at + OPEN.lasts + LOOK.last
/** The picture of the real thing, which is how a round begins. */
export const STILL = 0

/** When the thing of a site sets off for Sulo and when it gets there; the same for what Sulo shows in an app. */
export const read = (site: number) => ({ leaves: READ.first + site * READ.each, arrives: READ.first + site * READ.each + ROLL })
export const show = (app: number) => ({ leaves: SHOW.first + app * SHOW.each, arrives: SHOW.first + app * SHOW.each + ROLL })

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

/** Everything the scene writes at `t` seconds. */
export function partsAt(time: number): Parts {
  const t = time % ROUND
  const folded = easeInOut(along(t, FOLD.at, FOLD.lasts))
  const opened = easeInOut(along(t, OPEN.at, OPEN.lasts))
  // The drawing is gone before the picture is large, so neither is ever seen through the other.
  const leaving = easeExit(along(t, OPEN.at - 0.05, 0.25))
  // Sulo gives a little every time something reaches it or leaves it, and is a size larger for each site it has read.
  const caught = SITES.filter((_, site) => t >= read(site).arrives).length
  const stirred = SITES.reduce((sum, _, index) => sum + give(t, read(index).arrives) + give(t, show(index).leaves), 0)
  const core = plop(t, STAND.core) * (0.82 + 0.06 * caught + 0.12 * stirred)
  const parts: Parts = {
    stage: { opacity: 1 },
    // The drawing draws back a little as it goes, and the picture comes out of its middle into its place.
    diagram: { transform: `scale(${n(1 - 0.06 * leaving)})`, opacity: t > FOLD.at ? 1 - leaving : 0 },
    // It floats three times up and down in a round, so the last moment of one is the first of the next.
    photo: {
      transform: `translate(0px, ${n(bob(t, sceneTiming.bob.far, ROUND / 3))}px) scale(${n(mix(1, FOLDED, folded * (1 - opened)))})`,
      opacity: folded < 1 || t >= OPEN.at ? 1 : 0,
    },
    core: { transform: `${move(CORE.x, CORE.y)} ${size(core)}`, opacity: popped(core) },
    'name-core': { opacity: easeOut(along(t, STAND.core + 0.25, 0.3)) },
    // The university's name, which gives way as the sites come out of it.
    campus: (() => {
      const there = plop(t, CAMPUS.plop)
      const broken = easeExit(along(t, CAMPUS.breaks, CAMPUS.lasts))
      return { transform: `translate(-50%, -50%) scale(${n(there * (1 - 0.25 * broken))})`, opacity: popped(there) * (1 - broken) }
    })(),
    // The tracks are laid once the sites are in their places.
    map: { opacity: easeOut(along(t, MAP, 0.4)) },
  }

  SITES.forEach((site, index) => {
    const { leaves } = read(index)
    const starts = SPREAD.first + index * SPREAD.each
    const stands = plop(t, starts, SPREAD.lasts)
    const out = easeOut(along(t, starts, SPREAD.lasts))
    const sent = give(t, leaves)
    // Each drifts on its own, out of step with the others.
    const drift = bob(t, sceneTiming.bob.near, 2.6 + index * 0.7, index / 3)
    parts[`site-${index}`] = { transform: `${move(mix(CAMPUS_AT.x, site.x, out), mix(CAMPUS_AT.y, site.y, out) + drift * out)} ${turn(site.turn + drift * 0.6)} ${size(stands * (1 + sent * 0.06), stands * (1 - sent * 0.08))}`, opacity: popped(stands) }
    const named = easeOut(along(t, NAMES.sites + index * NAMES.each, 0.3))
    parts[`name-site-${index}`] = { transform: `translate(-50%, ${n(-6 * (1 - named))}px)`, opacity: named }
    rolling(parts, `in-${index}`, TRACKS_IN[index], t, leaves)
  })

  APPS.forEach((app, index) => {
    const { leaves, arrives } = show(index)
    const landed = give(t, arrives)
    const stands = plop(t, STAND.apps + index * STAND.each)
    parts[`app-${index}`] = { transform: `${move(app.x, app.y)} ${size(stands * (1 + landed * 0.08), stands * (1 - landed * 0.1))}`, opacity: popped(stands) }
    parts[`lit-${index}`] = { opacity: easeOut(along(t, arrives, 0.25)) }
    for (let line = 0; line < LINES; line += 1) parts[`line-${index}-${line}`] = { transform: `scaleX(${n(swing(along(t, arrives + 0.15 + line * 0.2, 0.25)))})` }
    const named = easeOut(along(t, NAMES.apps + index * NAMES.each, 0.3))
    parts[`name-${index}`] = { transform: `translate(-50%, ${n(6 * (1 - named))}px)`, opacity: named }
    rolling(parts, `out-${index}`, TRACKS_OUT[index], t, leaves)
  })
  return rounded(parts)
}
