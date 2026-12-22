import { useTranslations } from 'next-intl'
import { LivingEyes } from '@/components/brand/sel'
import { Brackets, Eyes } from '@/components/brand/sel-shapes'
import { SceneHold } from '@/components/scene/scene-hold'
import { CtaLetter } from '@/components/site/cta-letter'
import { CtaStage } from '@/components/site/cta-stage'
import { Action } from '@/components/sheet/action'
import { CONTACT, CV_PATH } from '@/data/profile'
import { leftBracketPath, LOCKUP, rightBracketPath, SEL, WORDMARK } from '@/lib/brand/sel-geometry'
import { WORDMARK_LETTERS } from '@/lib/brand/wordmark-paths'

const { markScale, markSize, gapHorizontal } = LOCKUP
const { S, R } = WORDMARK
const WIDTH = markSize.w + gapHorizontal + WORDMARK.width
/** A stroke that can be drawn from its start to its end: one dash as long as the whole of it. */
const drawn = (name: string) => ({ 'data-part': name, pathLength: 1, className: 'cta-stroke' })

/**
 * The lockup at the size of a poster: Sel and "ikrar", every stroke a part of
 * the band's scene, so it can be drawn line by line. The geometry is that of
 * lib/brand/sel-geometry.ts, untouched; only the order of drawing is new. The
 * dot of the i is not drawn here: it is the ball of the scene, set over the
 * lockup in the same place and size (components/site/cta-stage.tsx).
 */
function BigLockup() {
  return (
    <svg viewBox={`0 0 ${WIDTH.toFixed(2)} ${WORDMARK.height}`} aria-hidden="true" className="cta-lockup">
      <defs>
        <clipPath id="cta-k-arms">
          <rect data-part="w-k-arms" x={66} y={56} width={88} height={112} className="cta-from-left" />
        </clipPath>
      </defs>
      <g transform={`translate(0 ${(WORDMARK.height - markSize.h).toFixed(2)}) scale(${markScale.toFixed(5)}) translate(${-SEL.bbox.x} ${-SEL.bbox.y})`}>
        <path d={leftBracketPath} strokeWidth={SEL.stroke} strokeLinejoin="round" {...drawn('mark-left')} />
        <path d={rightBracketPath} strokeWidth={SEL.stroke} strokeLinejoin="round" {...drawn('mark-right')} />
        <g data-part="mark-eyes" className="cta-from-middle">
          <g data-part="mark-look">
            <g data-gaze="px">
              <g data-part="mark-lids" className="cta-from-middle">
                <Eyes />
              </g>
            </g>
          </g>
        </g>
      </g>
      <g transform={`translate(${(markSize.w + gapHorizontal).toFixed(2)} 0)`}>
        {WORDMARK_LETTERS.map((letter) =>
          letter.parts.map((part, index) => {
            const name = `w-${letter.id}`
            if (part.kind === 'ring') return <circle key="ring" cx={part.cx} cy={part.cy} r={R} strokeWidth={S} {...drawn(`${name}-ring`)} />
            if (part.kind === 'fill') return <polygon key="fill" points={part.points} clipPath="url(#cta-k-arms)" className="cta-fill" />
            return <path key={index} d={part.d} strokeWidth={S} {...drawn(name)} />
          }),
        )}
      </g>
    </svg>
  )
}

/** The question, what he is open to, and the two ways to act on it: the same words wherever a page closes with them. */
function CtaWords() {
  const t = useTranslations('footer')

  return (
    <>
      <p id="cta-statement" className="cta-statement text-balance">
        {t('statement')}
      </p>
      <p className="cta-note text-pretty">{t('writeNote')}</p>
      <p data-cta-write className="cta-actions">
        <Action href={`mailto:${CONTACT.email}`} variant="primary">
          {t('write')}
        </Action>
        <Action href={CV_PATH} variant="secondary" external>
          {t('cv')}
        </Action>
      </p>
    </>
  )
}

/**
 * The landing page's close, before the footer: a band of the signal colour
 * across the whole window and no taller than it: the words, a scene beside
 * them (components/site/cta-letter.tsx), and the lockup at poster size with a
 * scene of its own (components/site/cta-stage.tsx). Both scenes are
 * decoration; the words and the buttons are there from the start.
 */
export function CtaBand() {
  const t = useTranslations('footer')

  // The same letter in both layouts; the band shows the one that fits the window (styles/cta.css).
  const letter = { to: t('scene.to'), lines: t.raw('scene.lines') as string[], reply: t.raw('scene.reply') as string[] }
  return (
    <section aria-labelledby="cta-statement" data-ground="signal" data-sweep data-holds className="cta-band">
      <CtaStage
        lockup={<BigLockup />}
        scene={
          <>
            <CtaLetter layout="wide" {...letter} />
            <CtaLetter layout="tall" {...letter} />
          </>
        }
      >
        <CtaWords />
      </CtaStage>
      <div className="page-column cta-hold">
        <SceneHold name="Ikrar" />
      </div>
    </section>
  )
}

/**
 * The close of a case study: the same words on the same colour, as one card
 * in the page's column, with Sel beside them looking at whoever is reading.
 * A reader who has just finished a study is the one most likely to write, so
 * the way to do it is there; the letter and the poster stay on the landing
 * page, where they are seen once.
 */
export function CtaClose() {
  return (
    <div data-ground="page" className="cta-close-ground">
      <div className="page-column">
        <section aria-labelledby="cta-statement" data-ground="signal" className="cta-close">
          <div className="min-w-0">
            <CtaWords />
          </div>
          <svg aria-hidden="true" data-face viewBox={`${SEL.bbox.x} ${SEL.bbox.y} ${SEL.bbox.w} ${SEL.bbox.h}`} className="cta-close-sel">
            <Brackets />
            <LivingEyes followCursor idleBlink />
          </svg>
        </section>
      </div>
    </div>
  )
}
