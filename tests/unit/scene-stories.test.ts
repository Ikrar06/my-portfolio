// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { COMPLAINTS } from '@/data/complaints'
import { RANGE, VIOLATIONS } from '@/components/scene/complaints-copy'
import * as complaints from '@/components/scene/complaints-story'
import { CAMPUS, SOURCES } from '@/components/scene/sulo-copy'
import * as sulo from '@/components/scene/sulo-story'
import { sceneTiming } from '@/lib/motion/tokens'
import { attributesOf, drawParts, move, n, popped, px, rounded, size, turn } from '@/lib/scene/draw'
import { headingOn, pathOf, pointOn, at } from '@/lib/scene/curve'

const steps = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) }, (_, index) => from + index * step)
const sane = (parts: ReturnType<typeof sulo.partsAt>) => {
  for (const part of Object.values(parts)) {
    expect(`${part.transform}${part.opacity}${part.dash}`).not.toMatch(/NaN|Infinity/)
    if (part.opacity !== undefined) expect(part.opacity >= 0 && part.opacity <= 1).toBe(true)
    if (part.dash !== undefined) expect(part.dash >= 0 && part.dash <= 1).toBe(true)
  }
}

describe('what a scene writes', () => {
  it('writes numbers short and never as minus nothing', () => {
    expect(n(1.23456)).toBe('1.23')
    expect(n(-0.001)).toBe('0')
    expect(move(1, 2.5)).toBe('translate(1px, 2.5px)')
    expect(size(2)).toBe('scale(2, 2)')
    expect(turn(-7.123)).toBe('rotate(-7.12deg)')
    expect(px(1, -2)).toBe('translate(1px, -2px)')
    expect([popped(0), popped(0.1), popped(1.15)]).toEqual([0, 0.4, 1])
    expect(rounded({ a: { opacity: 1.2 }, b: { opacity: 0.12345 }, c: {} })).toEqual({ a: { opacity: 1 }, b: { opacity: 0.123 }, c: {} })
  })

  it('gives a rendered part what the moment says, as attributes or as a style', () => {
    const { drawn, set } = attributesOf({ a: { transform: 'translate(1 2)', opacity: 0.5 } })
    expect(drawn('a')).toEqual({ 'data-part': 'a', style: { transform: 'translate(1 2)', opacity: 0.5 } })
    expect(set('a', { left: '10%' })).toEqual({ 'data-part': 'a', style: { left: '10%', transform: 'translate(1 2)', opacity: 0.5 } })
    expect(drawn('missing')).toEqual({ 'data-part': 'missing', style: { transform: undefined, opacity: undefined } })
  })

  it('leans in layers: what is marked with a depth moves against the pointer by that much, and straightens with the scene', () => {
    const root = document.createElement('div')
    root.innerHTML = '<i data-part="far" data-depth="2"></i><i data-part="near" data-depth="-6"></i><i data-part="flat"></i>'
    const [far, near, flat] = [...root.querySelectorAll('i')]
    const { lean, dispose } = drawParts(root, () => ({}), 0)
    lean(1, -0.5)
    expect([far.style.translate, near.style.translate, flat.style.translate]).toEqual(['2px -1px', '-6px 3px', ''])
    lean(0, 0)
    expect(far.style.translate).toBe('')
    lean(1, 1)
    dispose()
    expect([root.style.transform, near.style.translate]).toEqual(['', ''])
  })

  it('writes each part only when it has changed, in the way its kind of element takes it', () => {
    const root = document.createElement('div')
    root.innerHTML = '<svg><g data-part="shape"></g><path data-part="line"></path></svg><span data-part="word"></span><b data-part="number"></b>'
    const shape = root.querySelector<SVGElement>('[data-part="shape"]')!
    const line = root.querySelector<SVGElement>('[data-part="line"]')!
    const { frame, lean, dispose } = drawParts(
      root,
      (t) => ({
        shape: { transform: `translate(${Math.floor(t)}px, 0px)`, opacity: 1 },
        line: { dash: 0.5 },
        word: { transform: 'scale(2)', opacity: 0.5 },
        number: { text: String(Math.floor(t)) },
        nowhere: { opacity: 1 },
      }),
      9,
    )
    frame(1.2)
    expect(shape.style.transform).toBe('translate(1px, 0px)')
    // A moment that asks for the same as the last one writes nothing.
    shape.style.transform = 'none'
    frame(1.6)
    expect(shape.style.transform).toBe('none')
    // Never as attributes, which would have the browser lay the drawing out again every frame.
    expect(shape.getAttribute('transform')).toBeNull()
    expect(line.style.strokeDashoffset).toBe('0.5')
    expect(line.getAttribute('stroke-dashoffset')).toBeNull()
    expect((root.querySelector('[data-part="word"]') as HTMLElement).style.transform).toBe('scale(2)')
    expect((root.querySelector('[data-part="word"]') as HTMLElement).style.opacity).toBe('0.5')
    expect(root.querySelector('[data-part="number"]')!.textContent).toBe('1')
    lean(0.5, -0.5)
    expect(root.style.transform).toContain('rotateY')
    lean(0, 0)
    expect(root.style.transform).toBe('')
    lean(1, 1)
    dispose()
    expect(root.style.transform).toBe('')
    expect(shape.style.transform).toBe('translate(9px, 0px)')
  })

  it('knows where and which way a place on a track is', () => {
    const curve = [at(0, 0), at(0, 10), at(0, 20), at(0, 30)] as const
    expect(pointOn(curve, 0.5)).toEqual({ x: 0, y: 15 })
    expect(headingOn(curve, 0.5)).toBeCloseTo(90)
    expect(pathOf(curve)).toBe('M0 0C0 10 0 20 0 30')
  })
})

describe('the story of NYC 311', () => {
  const at = (t: number) => complaints.partsAt(t, RANGE.en)

  it('shows only what the study found: six kinds, every pair of them, and one pair above the rest', () => {
    expect(complaints.NODES).toHaveLength(COMPLAINTS.length)
    expect(complaints.LINKS).toHaveLength(14)
    expect(complaints.LINKS.some(({ a, b }) => a === complaints.STRONGEST[0] && b === complaints.STRONGEST[1])).toBe(false)
    expect([COMPLAINTS[complaints.STRONGEST[0]], COMPLAINTS[complaints.STRONGEST[1]]]).toEqual(['Paint/Plaster', 'Door/Window'])
    expect(new Set(complaints.LINKS.map((link) => link.weight)).size).toBeGreaterThan(1)
  })

  it('is the same every time it is asked, and starts over after a round', () => {
    expect(at(3.3)).toEqual(at(3.3))
    expect(at(3.3 + complaints.ROUND)['kind-0'].opacity).toBe(at(3.3)['kind-0'].opacity)
  })

  it('stands the street up first, from close by, and draws back as the complaints go up', () => {
    expect(at(0)['building-0'].opacity).toBe(0)
    expect(at(1)['building-8'].opacity).toBe(1)
    expect(at(0.5).world.transform).toContain('scale(1.45)')
    expect(at(3).world.transform).toBe('translate(0px, 0px) scale(1)')
    expect(at(1)['kind-0'].opacity).toBe(0)
  })

  it('sends every complaint from a building into its kind, which swells as it catches one', () => {
    const flying = (t: number) => Object.entries(at(t)).filter(([name, part]) => name.startsWith('dot-') && part.opacity === 1).length
    expect(flying(1)).toBe(0)
    expect(flying(2.4)).toBeGreaterThan(3)
    expect(flying(4.2)).toBe(0)
    const sizeOf = (t: number) => Number(/scale\(([\d.]+)/.exec(at(t)['kind-0'].transform!)![1])
    expect(sizeOf(4.4)).toBeGreaterThan(sizeOf(2.2))
  })

  it('joins the kinds one after another, then marks the strongest pair and names its lift', () => {
    expect(at(3.4)['link-0'].dash).toBe(1)
    expect(at(3.4)['link-13'].dash).toBe(1)
    expect(at(4.1)['link-0'].dash).toBe(0)
    expect(at(4.7)['link-13'].dash).toBeLessThan(0.2)
    expect(at(4.7).strongest.dash).toBe(1)
    expect(at(4.7).lift.opacity).toBe(0)
    expect(at(5.9).strongest.dash).toBe(0)
    expect(at(5.9).lift.opacity).toBe(1)
    expect(at(5.9)['hot-3'].opacity).toBe(1)
  })

  it('searches the street, lights the buildings with the whole pattern as it reaches them, and counts up to the range that was found', () => {
    const lit = (t: number) => complaints.MARKED.map((index) => at(t)[`marked-${index}`].opacity! > 0.5)
    expect(lit(5.9)).toEqual([false, false, false])
    expect(lit(6.55)).toEqual([true, false, false])
    expect(lit(7.4)).toEqual([true, true, true])
    expect(at(5.9).count.opacity).toBe(0)
    const [low, high] = complaints.counted(7.6)
    expect(low).toBeLessThan(VIOLATIONS.low)
    expect(high).toBeLessThan(VIOLATIONS.high)
    expect(complaints.counted(complaints.STILL)).toEqual([VIOLATIONS.low, VIOLATIONS.high])
    expect(at(complaints.STILL)['count-text'].text).toBe('12 to 44x')
    expect(complaints.partsAt(complaints.STILL, RANGE.id)['count-text'].text).toBe('12 hingga 44x')
  })

  it('rests with everything found, then goes, and never writes a number that is not one', () => {
    const still = at(complaints.STILL)
    expect([still.stage.opacity, still.lift.opacity, still.count.opacity, still['name-5'].opacity, still.search.opacity]).toEqual([1, 1, 1, 1, 0])
    expect(at(complaints.ROUND - 0.06).stage.opacity).toBeLessThan(0.05)
    for (const t of steps(0, complaints.ROUND, 0.11)) sane(at(t))
  })
})

describe('the story of Sulo', () => {
  const at = sulo.partsAt

  it('runs a track from each campus site into Sulo, and one from Sulo to the door of each of its three forms', () => {
    expect(SOURCES).toEqual(['SIKOLA', 'NEOSIA', 'Sipakamase'])
    expect(sulo.TRACKS_IN).toHaveLength(SOURCES.length)
    expect(sulo.TRACKS_OUT).toHaveLength(3)
    sulo.TRACKS_IN.forEach((track, index) => {
      expect(track[0].x).toBe(sulo.SITES[index].x)
      expect(track[3].x).toBe(sulo.CORE.x)
      expect(track[3].y).toBeLessThan(sulo.CORE.y)
    })
    sulo.TRACKS_OUT.forEach((track, index) => {
      expect(track[0].x).toBe(sulo.CORE.x)
      expect(track[3].x).toBe(sulo.APPS[index].x)
      expect(track[3].y).toBeLessThan(sulo.APPS[index].y)
    })
  })

  it('opens on the picture of the real thing, which folds up into Sulo itself', () => {
    const { FOLD } = sulo
    expect(sulo.STILL).toBe(0)
    for (const t of [0, FOLD.at / 2, FOLD.at]) {
      expect([at(t).photo.opacity, at(t).diagram.opacity], `at ${t}`).toEqual([1, 0])
      expect(at(t).photo.transform).toContain('scale(1)')
    }
    // It gets smaller all the way to where Sulo stands, and is gone once Sulo is there.
    const wide = (t: number) => Number(/scale\(([\d.]+)\)/.exec(at(t).photo.transform!)![1])
    const sizes = steps(FOLD.at, FOLD.at + FOLD.lasts, 0.05).map(wide)
    sizes.slice(1).forEach((size, index) => expect(size).toBeLessThanOrEqual(sizes[index]))
    expect(wide(FOLD.at + FOLD.lasts)).toBeLessThan(0.25)
    expect([at(FOLD.at + FOLD.lasts).photo.opacity, at(FOLD.at + FOLD.lasts).core.opacity]).toEqual([0, 1])
  })

  it('never shows the mark or the drawing through the picture: it is whole or it is not there, and has the frame to itself once it is large', () => {
    const wide = (t: number) => Number(/scale\(([\d.]+)\)/.exec(at(t).photo.transform!)![1])
    for (const t of steps(0, sulo.ROUND, 0.02)) {
      expect([0, 1], `at ${t}`).toContain(at(t).photo.opacity)
      const { photo, diagram, map } = at(t)
      if (photo.opacity && wide(t) > 0.3 && map.opacity) expect(diagram.opacity, `at ${t}`).toBe(0)
    }
  })

  it('leaves room over every site for its name', () => {
    for (const { y } of sulo.SITES) expect(y - 30).toBeGreaterThanOrEqual(24)
  })

  it('then stands the university over it, whose name gives way as the three sites come out of it', () => {
    const { CAMPUS: name } = sulo
    const opening = at(name.breaks - 0.1)
    expect(opening.campus.opacity).toBe(1)
    expect([opening['site-0'].opacity, opening.map.opacity, opening['app-0'].opacity]).toEqual([0, 0, 0])
    expect(sulo.CAMPUS_AT.y).toBeLessThan(sulo.CORE.y)
    // On their way out the sites are between the name and their places.
    const x = (t: number, index: number) => Number(/translate\(([\d.]+)/.exec(at(t)[`site-${index}`].transform!)![1])
    expect(x(name.breaks + 0.05, 0)).toBeLessThan(sulo.CAMPUS_AT.x)
    expect(x(name.breaks + 0.05, 0)).toBeGreaterThan(sulo.SITES[0].x)
    const spread = sulo.read(0).leaves - 0.05
    expect([x(spread, 0), x(spread, 2)]).toEqual([sulo.SITES[0].x, sulo.SITES[2].x])
    expect([at(spread).campus.opacity, at(spread).map.opacity]).toEqual([0, 1])
    expect(at(sulo.STILL).campus.opacity).toBe(0)
  })

  it('stands the three sites apart, out of line and each drifting on its own', () => {
    expect(new Set(sulo.SITES.map((site) => site.y)).size).toBe(3)
    expect(new Set(sulo.SITES.map((site) => site.turn)).size).toBe(3)
    const drift = (t: number) => [0, 1, 2].map((index) => at(t)[`site-${index}`].transform)
    const apart = sulo.read(0).leaves - 0.3
    expect(new Set(drift(apart).map((transform) => /rotate\(([-\d.]+)deg\)/.exec(transform!)![1])).size).toBe(3)
    expect(drift(apart)).not.toEqual(drift(apart + 0.25))
    expect(at(apart)['site-2'].opacity).toBe(1)
    expect(at(0.1)['site-0'].opacity).toBe(0)
  })

  it('reads every site into Sulo before it shows anything, and Sulo grows with each one', () => {
    const last = sulo.read(2).arrives
    expect(sulo.show(0).leaves).toBeGreaterThan(last)
    expect(at(sulo.read(0).leaves + 0.35)['ball-in-0'].opacity).toBe(1)
    expect(at(sulo.read(0).leaves + 0.35)['trail-in-0'].dash).toBeGreaterThan(0)
    expect(at(last + 0.2)['trail-in-2'].dash).toBe(0)
    expect(at(last + 0.2)['ball-in-2'].opacity).toBe(0)
    const sizeOf = (t: number) => Number(/scale\(([\d.]+)/.exec(at(t).core.transform!)![1])
    expect(sizeOf(last + 0.33)).toBeGreaterThan(sizeOf(sulo.read(0).leaves))
  })

  it('lights each of its forms as what Sulo gathered reaches it, one after another, and writes its screen', () => {
    const lit = (t: number) => [0, 1, 2].map((index) => at(t)[`lit-${index}`].opacity! > 0.5)
    expect(lit(sulo.show(0).leaves)).toEqual([false, false, false])
    expect(lit(sulo.show(0).arrives + 0.2)).toEqual([true, false, false])
    expect(lit(sulo.show(1).arrives + 0.2)).toEqual([true, true, false])
    expect(lit(sulo.show(2).arrives + 0.2)).toEqual([true, true, true])
    expect(at(sulo.show(0).arrives)['line-0-1'].transform).toBe('scaleX(0)')
    expect(at(sulo.show(2).arrives + 0.7)['line-2-1'].transform).toBe('scaleX(1)')
  })

  it('ends every round on the picture of the real thing, and the next round begins with it still there', () => {
    const shown = at(sulo.show(2).arrives + 0.6)
    expect([shown.diagram.opacity, shown.photo.opacity]).toEqual([1, 0])
    for (const t of [sulo.ROUND - 1.5, sulo.ROUND - 0.01, sulo.ROUND, sulo.ROUND + 1]) {
      expect([at(t).stage.opacity, at(t).diagram.opacity, at(t).photo.opacity], `at ${t}`).toEqual([1, 0, 1])
      expect(at(t).photo.transform).toContain('scale(1)')
    }
    expect(at(sulo.ROUND)).toEqual(at(0))
    expect(at(sulo.ROUND + 3.3)).toEqual(at(3.3))
  })

  it('shows the real thing for at least two fifths of every round, and nothing of it is ever an empty card', () => {
    const every = steps(0, sulo.ROUND, 0.05)
    const whole = every.filter((t) => at(t).photo.opacity === 1 && at(t).photo.transform!.includes('scale(1)'))
    expect(whole.length / every.length).toBeGreaterThanOrEqual(0.4)
    for (const t of every) expect(at(t).photo.opacity! + at(t).core.opacity!, `at ${t}`).toBeGreaterThanOrEqual(0.5)
  })

  it('lets the picture float, a little and never far, and never writes a number that is not one', () => {
    const lift = (t: number) => Number(/translate\(0px, (-?[\d.]+)px\)/.exec(at(t).photo.transform!)![1])
    expect(lift(sulo.STILL)).not.toBe(lift(sulo.STILL + 0.7))
    for (const t of steps(0, sulo.ROUND, 0.09)) {
      expect(Math.abs(lift(t))).toBeLessThanOrEqual(sceneTiming.bob.far)
      sane(at(t))
    }
  })
})
