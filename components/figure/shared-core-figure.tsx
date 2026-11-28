import { useTranslations } from 'next-intl'
import { DotPattern } from '@/components/figure/dot-pattern'
import { FigureFrame, step } from '@/components/figure/figure-frame'

const WIDTH = 576
const HEIGHT = 320

/** The shared core, on the left. */
const CORE = { x: 32, y: 96, size: 128 }
const CORE_MID = { x: CORE.x + CORE.size, y: CORE.y + CORE.size / 2 }

/** The three apps, on the right: a browser window and two phones. */
const DEVICES = [
  { id: 'extension', x: 304, y: 28, width: 240, height: 84, bar: 14 },
  { id: 'android', x: 304, y: 148, width: 96, height: 144, bar: 0 },
  { id: 'iphone', x: 448, y: 148, width: 96, height: 144, bar: 0 },
] as const

const ROWS = 3
const TRUNK_X = 248

/** Lowest line of the drawing, where the connector to the far phone runs. */
const UNDER_Y = 308

/**
 * A right-angled connector from the core to a device. The first two enter
 * from the left; the far phone is reached from underneath, so its line never
 * crosses the phone beside it.
 */
const connector = (device: (typeof DEVICES)[number]) => {
  const start = `M${CORE_MID.x} ${CORE_MID.y}H${TRUNK_X}`
  if (device.id === 'iphone') {
    return `${start}V${UNDER_Y}H${device.x + device.width / 2}V${device.y + device.height}`
  }
  return `${start}V${device.y + device.height / 2}H${device.x}`
}

/**
 * Sulo's architecture as a drawing: one shared core feeding a browser
 * extension, an Android app and an iPhone app. On hover the connections are
 * drawn, then the same three rows of content arrive in each app.
 */
export function SharedCoreFigure({ number }: { number: string }) {
  const t = useTranslations('work.figures.sulo')
  const apps = t.raw('apps') as string[]

  return (
    <FigureFrame number={number} caption={t('caption')}>
      <svg
        role="img"
        aria-label={t('alt')}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        shapeRendering="crispEdges"
        className="h-auto w-full max-w-[36rem] border border-line"
      >
        <defs>
          <DotPattern id="core-fill" density={8} />
          <DotPattern id="row-fill" density={12} />
        </defs>

        {DEVICES.map((device) => (
          <path key={device.id} d={connector(device)} fill="none" className="stroke-fg" strokeWidth={1} {...step(1)} />
        ))}

        <rect x={CORE.x} y={CORE.y} width={CORE.size} height={CORE.size} className="fill-bg stroke-fg" strokeWidth={1} />
        <rect x={CORE.x} y={CORE.y} width={CORE.size} height={CORE.size} fill="url(#core-fill)" />
        <rect x={CORE.x + 48} y={CORE.y + 48} width={32} height={32} className="fill-accent" />
        <text x={CORE.x} y={CORE.y + CORE.size + 22} className="fill-fg font-mono text-[11px]">
          {t('core')}
        </text>

        {DEVICES.map((device, index) => (
          <g key={device.id}>
            <rect x={device.x} y={device.y} width={device.width} height={device.height} className="fill-bg stroke-fg" strokeWidth={1} />
            {device.bar > 0 ? (
              <line x1={device.x} y1={device.y + device.bar} x2={device.x + device.width} y2={device.y + device.bar} className="stroke-fg" strokeWidth={1} />
            ) : null}
            {Array.from({ length: ROWS }, (_, row) => {
              const top = device.y + device.bar + 14 + row * ((device.height - device.bar - 28) / ROWS)
              return (
                <g key={row} {...step(2 + row)}>
                  <rect x={device.x + 12} y={top} width={8} height={8} className="fill-accent" />
                  <rect x={device.x + 28} y={top} width={device.width - 40 - row * 12} height={8} fill="url(#row-fill)" />
                </g>
              )
            })}
            <text
              x={device.x}
              y={device.y - 8}
              className="fill-muted font-mono text-[11px]"
            >
              {apps[index]}
            </text>
          </g>
        ))}
      </svg>
    </FigureFrame>
  )
}
