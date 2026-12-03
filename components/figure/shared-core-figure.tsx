import type { CSSProperties } from 'react'
import { useTranslations } from 'next-intl'
import { DotPattern } from '@/components/figure/dot-pattern'
import { RampPattern } from '@/components/figure/ramp-pattern'
import { Drawing, NARROW_WIDTH, Sheet, WIDE_WIDTH, type DrawingLayout } from '@/components/figure/drawing'
import { FigureFrame, step } from '@/components/figure/figure-frame'

type DeviceId = 'extension' | 'android' | 'iphone'

type Device = {
  id: DeviceId
  x: number
  y: number
  width: number
  height: number
  /** Height of a browser's title bar; a phone has none. */
  bar: number
  /** Baseline of the device's name. */
  label: { x: number; y: number }
  /** The line from the shared core to this device, in right angles, ending on its top or left edge. */
  connector: string
}

type Layout = {
  id: DrawingLayout
  width: number
  height: number
  core: { x: number; y: number; size: number }
  coreLabel: { x: number; y: number }
  /** How much shorter each row of content is than the one above it. */
  rowStep: number
  devices: readonly Device[]
}

const ROWS = 3

/**
 * The core on the left, the apps on the right. The browser is reached from
 * the side; the two phones hang from one rail that runs above them, so no
 * line crosses a device or a name.
 */
const WIDE: Layout = {
  id: 'wide',
  width: WIDE_WIDTH,
  height: 320,
  core: { x: 32, y: 96, size: 128 },
  coreLabel: { x: 32, y: 246 },
  rowStep: 12,
  devices: [
    { id: 'extension', x: 304, y: 28, width: 240, height: 84, bar: 14, label: { x: 304, y: 20 }, connector: 'M160 160H248V70H304' },
    { id: 'android', x: 304, y: 148, width: 96, height: 144, bar: 0, label: { x: 304, y: 140 }, connector: 'M160 160H248V124H376V148' },
    { id: 'iphone', x: 448, y: 148, width: 96, height: 144, bar: 0, label: { x: 448, y: 140 }, connector: 'M160 160H248V124H520V148' },
  ],
}

/** The core on top, the three apps in a row below it, each hanging from one rail and named underneath. */
const NARROW: Layout = {
  id: 'narrow',
  width: NARROW_WIDTH,
  height: 304,
  core: { x: 104, y: 16, size: 96 },
  coreLabel: { x: 212, y: 68 },
  rowStep: 6,
  devices: [
    { id: 'extension', x: 16, y: 156, width: 120, height: 84, bar: 14, label: { x: 16, y: 258 }, connector: 'M152 112V134H76V156' },
    { id: 'android', x: 148, y: 156, width: 64, height: 112, bar: 0, label: { x: 148, y: 286 }, connector: 'M152 112V134H180V156' },
    { id: 'iphone', x: 224, y: 156, width: 64, height: 112, bar: 0, label: { x: 224, y: 286 }, connector: 'M152 112V134H256V156' },
  ],
}

function DeviceRows({ device, rowStep, pattern }: { device: Device; rowStep: number; pattern: string }) {
  const pitch = (device.height - device.bar - 28) / ROWS

  return Array.from({ length: ROWS }, (_, row) => {
    const top = device.y + device.bar + 14 + row * pitch
    return (
      <g key={row} {...step(8 + row * 1.5, 'wipe')}>
        <rect x={device.x + 12} y={top} width={8} height={8} className="fill-accent" />
        <rect data-row x={device.x + 28} y={top} width={device.width - 40 - row * rowStep} height={8} fill={`url(#${pattern})`} />
      </g>
    )
  })
}

function SharedCoreDrawing({ layout }: { layout: Layout }) {
  const t = useTranslations('work.figures.sulo')
  const apps = t.raw('apps') as string[]
  const { core } = layout
  const pattern = (name: string) => `${name}-fill-${layout.id}`

  return (
    <Drawing layout={layout.id} width={layout.width} height={layout.height} label={t('alt')} crisp>
      <defs>
        <RampPattern id={pattern('core')} y={core.y} height={core.size} from={0.85} to={0.12} className="fill-fg" />
        <DotPattern id={pattern('row')} density={12} />
      </defs>

      {layout.devices.map((device) => (
        <path key={device.id} data-connector={device.id} d={device.connector} fill="none" className="stroke-fg" strokeWidth={1} {...step(0, 'line', 720)} />
      ))}

      <rect x={core.x} y={core.y} width={core.size} height={core.size} className="fill-fg" />
      <g data-lift="core" className="lifted-plate" style={{ '--k': 0 } as CSSProperties}>
        <rect x={core.x} y={core.y} width={core.size} height={core.size} className="fill-bg stroke-fg" strokeWidth={1} />
        <rect x={core.x} y={core.y} width={core.size} height={core.size} fill={`url(#${pattern('core')})`} />
        <rect x={core.x + core.size / 2 - 16} y={core.y + core.size / 2 - 16} width={32} height={32} className="fill-accent" />
      </g>
      <text x={layout.coreLabel.x} y={layout.coreLabel.y} className="fill-fg font-mono text-[11px]">
        {t('core')}
      </text>

      {layout.devices.map((device, index) => (
        <g key={device.id}>
          <rect x={device.x} y={device.y} width={device.width} height={device.height} className="fill-fg" />
          <g data-lift={device.id} className="lifted-plate" style={{ '--k': index + 1 } as CSSProperties}>
            <rect data-device={device.id} x={device.x} y={device.y} width={device.width} height={device.height} className="fill-bg stroke-fg" strokeWidth={1} />
            {device.bar > 0 ? (
              <line x1={device.x} y1={device.y + device.bar} x2={device.x + device.width} y2={device.y + device.bar} className="stroke-fg" strokeWidth={1} />
            ) : null}
            <DeviceRows device={device} rowStep={layout.rowStep} pattern={pattern('row')} />
          </g>
          <text x={device.label.x} y={device.label.y} className="fill-muted font-mono text-[11px]">
            {apps[index]}
          </text>
        </g>
      ))}
    </Drawing>
  )
}

/**
 * Sulo's architecture as a drawing: one shared core feeding a browser
 * extension, an Android app and an iPhone app. Played in steps, the
 * connections are drawn, then the same three rows of content arrive in each app.
 * Every plate lies on a dark base of its own size; opened, the core and then
 * each app lift off their bases in turn and lean with the pointer.
 */
export function SharedCoreFigure({ number }: { number: string }) {
  const t = useTranslations('work.figures.sulo')

  return (
    <FigureFrame number={number} caption={t('caption')}>
      <Sheet>
        <SharedCoreDrawing layout={WIDE} />
        <SharedCoreDrawing layout={NARROW} />
      </Sheet>
    </FigureFrame>
  )
}
