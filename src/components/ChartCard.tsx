import { useState, type ReactNode } from 'react'
import { BarChart, type Bar } from './BarChart'
import { Card } from './ui'
import { formatNumber } from '../lib/values'
import { t } from '../i18n'

/** A chart with a "Tabla" toggle, so every figure is also readable as rows. */
export function ChartCard({ title, source, bars, format = formatNumber, unit, height, extra }: {
  title: ReactNode
  source?: string | string[]
  bars: Bar[]
  format?: (n: number) => string
  unit?: string
  height?: number
  extra?: ReactNode
}) {
  const [asTable, setAsTable] = useState(false)
  return (
    <Card
      title={title}
      source={source}
      actions={
        <button className="button" type="button" aria-pressed={asTable} onClick={() => setAsTable((v) => !v)}>
          {t().common.table}
        </button>
      }
    >
      {extra}
      {asTable ? (
        <div className="table-wrap">
          <div className="table-scroll" style={{ maxHeight: height ?? 300 }}>
            {bars.map((b) => (
              <div className="tr" key={b.key} style={{ gridTemplateColumns: '1fr auto' }}>
                <div className="td">{b.label}</div>
                <div className="td right">{format(b.value)}{unit}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <BarChart bars={bars} format={format} unit={unit} height={height} />
      )}
    </Card>
  )
}
