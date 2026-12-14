import { Stage } from '@/components/scene/stage'
import type { SkillGroup } from '@/data/about'

/**
 * What he works with: every group open, one compact block each in a single
 * rounded panel. A block is its name, how many things are in it, and the
 * things themselves as chips. When the panel comes into view the blocks fall
 * into place and their chips plop in, once (components/scene/skills-story.ts).
 */
export function SkillBlocks({ groups, label }: { groups: readonly SkillGroup[]; label: string }) {
  return (
    <Stage story="skills" input={{ blocks: groups.map((group) => group.items.length) }}>
      <dl aria-label={label} className="skills">
        {groups.map((group, block) => (
          <div key={group.id} data-part={`block-${block}`} className="skill-block">
            <dt className="skill-name">
              {group.label}
              <span className="skill-count">{group.items.length}</span>
            </dt>
            <dd>
              <ul className="skill-items">
                {group.items.map((item, chip) => (
                  <li key={item} data-part={`chip-${block}-${chip}`}>
                    {item}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
    </Stage>
  )
}
