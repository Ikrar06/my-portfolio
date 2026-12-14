import { useTranslations } from 'next-intl'
import { Drawing, Field, FITTED, NARROW_WIDTH, WIDE_WIDTH } from '@/components/figure/drawing'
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
  id: 'wide' | 'narrow'
  width: number
  height: number
  core: { x: number; y: number; width: number; height: number }
  /** How much shorter each row of content is than the one above it. */
  rowStep: number
  devices: readonly Device[]
}

const ROWS = 3
const LINE = 2
const ROUND = { core: 20, device: 14, row: 4 }

/**
 * The core on the left, the apps on the right. The browser is reached from
 * the side; the two phones hang from one rail that runs above them, so no
 * line crosses a device or a name.
 */
const WIDE: Layout = {
  id: 'wide',
  width: WIDE_WIDTH,
  height: 304,
  core: { x: 8, y: 96, width: 152, height: 128 },
  rowStep: 12,
  devices: [
    { id: 'extension', x: 304, y: 28, width: 264, height: 84, bar: 16, label: { x: 304, y: 18 }, connector: 'M160 160H248V70H304' },
    { id: 'android', x: 304, y: 154, width: 112, height: 144, bar: 0, label: { x: 304, y: 144 }, connector: 'M160 160H248V124H392V154' },
    { id: 'iphone', x: 456, y: 154, width: 112, height: 144, bar: 0, label: { x: 456, y: 144 }, connector: 'M160 160H248V124H544V154' },
  ],
}

/** The core on top, the three apps in a row below it, each hanging from one rail and named underneath. */
const NARROW: Layout = {
  id: 'narrow',
  width: NARROW_WIDTH,
  height: 288,
  core: { x: 76, y: 4, width: 152, height: 88 },
  rowStep: 6,
  devices: [
    { id: 'extension', x: 4, y: 140, width: 132, height: 84, bar: 16, label: { x: 4, y: 246 }, connector: 'M152 92V116H70V140' },
    { id: 'android', x: 152, y: 140, width: 66, height: 112, bar: 0, label: { x: 152, y: 274 }, connector: 'M152 92V116H185V140' },
    { id: 'iphone', x: 234, y: 140, width: 66, height: 112, bar: 0, label: { x: 234, y: 274 }, connector: 'M152 92V116H267V140' },
  ],
}

function DeviceRows({ device, rowStep }: { device: Device; rowStep: number }) {
  const pitch = (device.height - device.bar - 28) / ROWS

  return Array.from({ length: ROWS }, (_, row) => {
    const top = device.y + device.bar + 14 + row * pitch
    return (
      <g key={row} {...step(8 + row * 1.5, 'wipe')}>
        <circle cx={device.x + 16} cy={top + 4} r={4} className="fill-fg" />
        <rect data-row x={device.x + 28} y={top} width={device.width - 40 - row * rowStep} height={8} rx={ROUND.row} className="fill-muted" />
      </g>
    )
  })
}

function SharedCoreDrawing({ layout }: { layout: Layout }) {
  const t = useTranslations('work.figures.sulo')
  const apps = t.raw('apps') as string[]
  const { core } = layout

  return (
    <Drawing layout={layout.id} width={layout.width} height={layout.height} label={t('alt')} shownOn={FITTED[layout.id]}>
      {layout.devices.map((device) => (
        <path
          key={device.id}
          data-connector={device.id}
          d={device.connector}
          fill="none"
          className="stroke-muted"
          strokeWidth={LINE}
          strokeLinecap="round"
          strokeLinejoin="round"
          {...step(0, 'line', 720)}
        />
      ))}

      <rect data-accent x={core.x} y={core.y} width={core.width} height={core.height} rx={ROUND.core} className="fill-accent" />
      <text x={core.x + core.width / 2} y={core.y + core.height / 2 + 5} textAnchor="middle" className="fill-on-accent font-mono text-[13px] font-medium">
        {t('core')}
      </text>

      {layout.devices.map((device, index) => (
        <g key={device.id}>
          <rect
            data-device={device.id}
            x={device.x}
            y={device.y}
            width={device.width}
            height={device.height}
            rx={ROUND.device}
            className="fill-surface stroke-fg"
            strokeWidth={LINE}
          />
          {device.bar > 0 ? (
            <line x1={device.x} y1={device.y + device.bar} x2={device.x + device.width} y2={device.y + device.bar} className="stroke-fg" strokeWidth={LINE} />
          ) : null}
          <DeviceRows device={device} rowStep={layout.rowStep} />
          <text x={device.label.x} y={device.label.y} className="fill-fg font-mono text-[12px]">
            {apps[index]}
          </text>
        </g>
      ))}
    </Drawing>
  )
}

/**
 * Sulo's architecture as a drawing: one shared core, the one block in the
 * accent, feeding a browser extension, an Android app and an iPhone app. The
 * connections are drawn first, then the same three rows of content arrive in
 * each app.
 */
export function SharedCoreFigure({ number }: { number: string }) {
  const t = useTranslations('work.figures.sulo')

  return (
    <FigureFrame number={number} caption={t('caption')} opens={false}>
      <Field>
        <SharedCoreDrawing layout={WIDE} />
        <SharedCoreDrawing layout={NARROW} />
      </Field>
    </FigureFrame>
  )
}
