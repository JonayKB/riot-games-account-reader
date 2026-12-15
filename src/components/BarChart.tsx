import { useLayoutEffect, useRef, useState } from 'react'
import { formatNumber } from '../lib/values'
import { t } from '../i18n'

export interface Bar {
  key: string
  /** Full label for tooltip and table, e.g. "marzo de 2024". */
  label: string
  /** Short axis label, or null to leave the tick empty. */
  tick: string | null
  value: number
}

const PAD = { top: 28, right: 8, bottom: 28, left: 48 }

function niceMax(v: number) {
  if (v <= 0) return 1
  const exp = Math.pow(10, Math.floor(Math.log10(v)))
  const f = v / exp
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * exp
}

/** Single-series column chart: neutral bars, the peak in the accent, hover tooltip. */
export function BarChart({ bars, height = 300, format = formatNumber, unit = '' }: { bars: Bar[]; height?: number; format?: (n: number) => string; unit?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(800)
  const [hover, setHover] = useState<number | null>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  if (!bars.length) return null
  const max = niceMax(Math.max(...bars.map((b) => b.value)))
  const peak = bars.reduce((best, b, i) => (b.value > bars[best].value ? i : best), 0)
  const plotW = Math.max(1, width - PAD.left - PAD.right)
  const plotH = height - PAD.top - PAD.bottom
  const slot = plotW / bars.length
  const barW = Math.max(1, Math.min(24, slot - 2))
  const x = (i: number) => PAD.left + i * slot + (slot - barW) / 2
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max)

  const barPath = (i: number, v: number) => {
    const h = Math.max(v > 0 ? 1 : 0, (v / max) * plotH)
    const r = Math.min(4, barW / 2, h)
    const x0 = x(i)
    const y0 = PAD.top + plotH
    const top = y0 - h
    return `M${x0},${y0}V${top + r}Q${x0},${top} ${x0 + r},${top}H${x0 + barW - r}Q${x0 + barW},${top} ${x0 + barW},${top + r}V${y0}Z`
  }

  const hovered = hover !== null ? bars[hover] : null

  return (
    <div className="chart" ref={ref} onMouseLeave={() => setHover(null)}>
      <svg height={height} role="img" aria-label={t().common.barChart(`${format(bars[peak].value)}${unit}`, bars[peak].label)}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="grid-line" x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} />
            <text className="axis-label" x={PAD.left - 8} y={y(t) + 4} textAnchor="end">{format(t)}</text>
          </g>
        ))}
        {bars.map((b, i) => (
          <path key={b.key} className={`bar ${i === peak ? 'is-peak' : ''} ${i === hover ? 'is-hover' : ''}`} d={barPath(i, b.value)} style={{ animationDelay: `${Math.min(i * (600 / bars.length), 600)}ms` }} />
        ))}
        {bars.map((b, i) =>
          b.tick ? (
            <text key={`t-${b.key}`} className="axis-label" x={x(i) + barW / 2} y={height - 8} textAnchor="middle">{b.tick}</text>
          ) : null,
        )}
        <text className="peak-label" x={Math.min(Math.max(x(peak) + barW / 2, PAD.left + 40), width - 60)} y={y(bars[peak].value) - 10} textAnchor="middle">
          {format(bars[peak].value)}{unit}
        </text>
        {/* Hit targets wider than the marks */}
        {bars.map((b, i) => (
          <rect key={`h-${b.key}`} x={PAD.left + i * slot} y={PAD.top} width={slot} height={plotH} fill="transparent" onMouseEnter={() => setHover(i)} />
        ))}
      </svg>
      {hovered && hover !== null && (
        <div className="tooltip" style={{ left: x(hover) + barW / 2, top: y(hovered.value) }}>
          <div className="tt-label">{hovered.label}</div>
          <div className="tt-value">{format(hovered.value)}{unit}</div>
        </div>
      )}
    </div>
  )
}
