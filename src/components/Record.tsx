import { asRows, formatDateTime, isObject, parseDate, str, type Row } from '../lib/values'
import { fieldLabel, t } from '../i18n'
import { DataTable } from './DataTable'

const DATE_KEY = /date|time|created|_utc$/i

function Value({ name, value }: { name: string; value: unknown }) {
  const m = t()
  if (value === null || value === undefined || value === '') return <span className="muted">—</span>
  if (Array.isArray(value)) {
    if (!value.length) return <span className="muted">{m.common.empty}</span>
    const rows = asRows(value)
    if (rows.length === value.length) return <DataTable rows={rows} filename={name} />
    return (
      <div className="chips">
        {value.map((v, i) => <span className="tag" key={i}>{str(isObject(v) ? JSON.stringify(v) : v)}</span>)}
      </div>
    )
  }
  if (isObject(value)) {
    if (!Object.keys(value).length) return <span className="muted">{m.common.empty}</span>
    return <RecordView record={value} />
  }
  if (typeof value === 'boolean') return <>{value ? m.common.yes : m.common.no}</>
  if (DATE_KEY.test(name)) {
    const d = parseDate(value)
    if (d) return <span className="num">{/^\d{4}-\d{2}-\d{2}$/.test(str(value)) ? str(value) : formatDateTime(d)}</span>
  }
  return <span className="num">{str(value)}</span>
}

/** A single JSON object as a definition list; nested lists become tables or tags. */
export function RecordView({ record }: { record: Row }) {
  return (
    <dl className="kv">
      {Object.entries(record).map(([k, v]) => (
        <div key={k} style={{ display: 'contents' }}>
          <dt>{fieldLabel(k)}</dt>
          <dd><Value name={k} value={v} /></dd>
        </div>
      ))}
    </dl>
  )
}
