'use client'

import { useEffect, useRef } from 'react'
import { activityStory, type ActivityInput } from '@/components/scene/activity-story'
import { growthStory, type GrowthInput } from '@/components/scene/growth-story'
import { skillsStory, type SkillsInput } from '@/components/scene/skills-story'
import { drawParts, type Parts } from '@/lib/scene/draw'
import { isCalm } from '@/lib/motion/calm'
import { frozenAt, playScene } from '@/lib/scene/engine'

type Told = { story: 'activity'; input: ActivityInput } | { story: 'growth'; input: GrowthInput } | { story: 'skills'; input: SkillsInput }
type StageProps = Told & { className?: string; children: React.ReactNode }

/** A story that says when it `ends` is told once: after that the stage leaves the loop for good. */
const told = (which: Told): { partsAt: (t: number) => Parts; still: number; ends?: number } =>
  which.story === 'activity' ? activityStory(which.input) : which.story === 'growth' ? growthStory(which.input) : skillsStory(which.input)

/**
 * Plays a story on what is rendered inside it: every element marked
 * `data-part` is moved by the story of that name, on the page's one loop
 * (lib/scene/engine.ts). What the server rendered inside is the story's still
 * moment, so nothing waits for this to be read.
 */
export function Stage({ story, input, className, children }: StageProps) {
  const root = useRef<HTMLDivElement>(null)
  // The input is a few plain values; told again only when one of them changes.
  const key = JSON.stringify(input)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const { partsAt, still, ends } = told({ story, input: JSON.parse(key) } as Told)
    const drawn = drawParts(el, partsAt, still)
    const { dispose } = drawn
    const once = ends !== undefined && frozenAt(window.location.search) === null
    let stop = () => {}
    const frame = (t: number) => {
      drawn.frame(t)
      // Stopping from inside the loop's own pass over its scenes is left for after it.
      if (once && t >= ends) queueMicrotask(() => stop())
    }
    // A story told once starts out of sight, so nothing is seen to jump back to its beginning.
    if (once && !isCalm()) drawn.frame(0)
    // These drawings are built up as the reader reaches them, so they open on their beginning.
    stop = playScene(el, { frame, still, opens: 0 }, null)
    return () => {
      stop()
      dispose()
    }
  }, [story, key])

  return (
    <div ref={root} data-scene={story} data-holds className={className}>
      {children}
    </div>
  )
}
