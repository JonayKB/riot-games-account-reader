import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { ArrowDown, ArrowUp, Download, Search } from 'lucide-react'
import { formatDateTime, formatNumber, isObject, parseDate, str, type Row } from '../lib/values'
import { fieldLabel, label as translate, t } from '../i18n'

export interface Column {
  key: string
  label?: string
  /** Custom cell renderer; `value` is the raw value. */
  render?: (value: unknown, row: Row) => ReactNode
  /** Value used for sorting, searching and CSV when it differs from the raw value. */
  value?: (row: Row) => unknown
  align?: 'right'
  width?: number
}

const ROW_HEIGHT = 36
const DATE_KEY = /date|time|created|timestamp|_utc$/i
const ID_KEY = /(^id$|_id$|_number$|^id_|number$|^transaction)/i

function cellText(key: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return value ? t().common.yes : t().common.no
  if (typeof value === 'number') {
    if (DATE_KEY.test(key) && value > 1e11) return formatDateTime(new Date(value))
    return ID_KEY.test(key) ? String(value) : formatNumber(value)
  }
  if (typeof value === 'string') {
    if (DATE_KEY.test(key)) {
      const d = parseDate(value)
      if (d) return formatDateTime(d)
    }
    return value
  }
  return JSON.stringify(value)
}

function csvEscape(v: string) {
  return /[",\n;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
}

export function DataTable({
  rows,
  columns,
  filename = 'data',
  filters: filterKeys,
  empty,
}: {
  rows: Row[]
  columns?: Column[]
  filename?: string
  /** Columns offered as dropdown filters; detected automatically when omitted. */
  filters?: string[]
  empty?: string
}) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null)
  const [selected, setSelected] = useState<Record<string, string>>({})
  const scrollRef = useRef<HTMLDivElement>(null)

  const cols = useMemo<Column[]>(() => {
    if (columns) return columns
    const keys = new Set<string>()
    for (const row of rows) for (const k of Object.keys(row)) keys.add(k)
    return [...keys].map((key) => {
      const sample = rows.slice(0, 200).map((r) => r[key])
      const numeric = sample.every((v) => v === null || v === undefined || typeof v === 'number')
      return { key, label: fieldLabel(key), align: numeric && !ID_KEY.test(key) ? ('right' as const) : undefined }
    })
  }, [rows, columns])

  const getValue = (col: Column, row: Row) => (col.value ? col.value(row) : row[col.key])

  const widths = useMemo(
    () =>
      cols.map((col) => {
        if (col.width) return col.width
        const header = (col.label ?? col.key).length
        const longest = rows
          .slice(0, 300)
          .reduce((m, r) => Math.max(m, cellText(col.key, getValue(col, r)).length), header)
        return Math.min(360, Math.max(96, longest * 7.4 + 32))
      }),
    [cols, rows],
  )

  const filterCols = useMemo(() => {
    const candidates = filterKeys ?? cols.map((c) => c.key)
    const out: { key: string; options: string[] }[] = []
    for (const key of candidates) {
      const col = cols.find((c) => c.key === key)
      if (!col || (!filterKeys && (col.align === 'right' || DATE_KEY.test(key) || ID_KEY.test(key)))) continue
      const values = new Set<string>()
      for (const row of rows) {
        const v = getValue(col, row)
        if (isObject(v) || Array.isArray(v)) break
        values.add(str(v))
        if (values.size > 30) break
      }
      if (values.size >= 2 && values.size <= 30 && (filterKeys || values.size < rows.length / 2)) {
        out.push({ key, options: [...values].sort() })
      }
      if (out.length >= 3) break
    }
    return out
  }, [cols, rows, filterKeys])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    let out = rows.filter((row) => {
      for (const [key, want] of Object.entries(selected)) {
        const col = cols.find((c) => c.key === key)
        if (want && col && str(getValue(col, row)) !== want) return false
      }
      if (!q) return true
      return cols.some((col) => {
        const v = getValue(col, row)
        return str(typeof v === 'object' ? JSON.stringify(v) : v).toLowerCase().includes(q) || cellText(col.key, v).toLowerCase().includes(q)
      })
    })
    if (sort) {
      const col = cols.find((c) => c.key === sort.key)
      if (col) {
        const key = (row: Row) => {
          const v = getValue(col, row)
          if (typeof v === 'number') return v
          if (DATE_KEY.test(col.key)) return parseDate(v)?.getTime() ?? str(v)
          const n = Number(v)
          return typeof v === 'string' && v !== '' && Number.isFinite(n) ? n : str(v).toLowerCase()
        }
        out = [...out].sort((a, b) => {
          const x = key(a)
          const y = key(b)
          return (x < y ? -1 : x > y ? 1 : 0) * sort.dir
        })
      }
    }
    return out
  }, [rows, cols, query, sort, selected])

  const virtual = useVirtualizer({
    count: visible.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12,
  })

  const template = widths.map((w) => `${w}px`).join(' ')
  const totalWidth = widths.reduce((a, b) => a + b, 0)

  function toggleSort(key: string) {
    setSort((s) => (s?.key !== key ? { key, dir: -1 } : s.dir === -1 ? { key, dir: 1 } : null))
  }

  function exportCsv() {
    const header = cols.map((c) => csvEscape(c.label ?? c.key)).join(',')
    const lines = visible.map((row) =>
      cols.map((c) => {
        const v = getValue(c, row)
        return csvEscape(typeof v === 'object' && v !== null ? JSON.stringify(v) : str(v))
      }).join(','),
    )
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${filename}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const m = t()
  if (!rows.length) return <div className="empty">{empty ?? m.common.noRows}</div>

  return (
    <div>
      <div className="toolbar">
        <label className="search">
          <Search size={16} strokeWidth={1.5} aria-hidden />
          <input className="input" placeholder={m.common.search} value={query} onChange={(e) => setQuery(e.target.value)} aria-label={m.common.searchTable} />
        </label>
        {filterCols.map((f) => (
          <select
            key={f.key}
            className="select"
            value={selected[f.key] ?? ''}
            onChange={(e) => setSelected((s) => ({ ...s, [f.key]: e.target.value }))}
            aria-label={m.common.filterBy(cols.find((c) => c.key === f.key)?.label ?? f.key)}
          >
            <option value="">{m.common.allOption(cols.find((c) => c.key === f.key)?.label ?? f.key)}</option>
            {f.options.map((o) => (
              <option key={o} value={o}>{o === '' ? m.common.emptyValue : translate(o)}</option>
            ))}
          </select>
        ))}
        <span className="spacer" />
        <button className="button" onClick={exportCsv} type="button">
          <Download size={16} strokeWidth={1.5} aria-hidden />
          CSV
        </button>
      </div>
      <div className="table-wrap">
        <div className="table-scroll" ref={scrollRef}>
          <div className="table" style={{ width: Math.max(totalWidth, 0) }} role="table" aria-rowcount={visible.length}>
            <div className="thead" role="rowgroup">
              <div className="tr" style={{ gridTemplateColumns: template }} role="row">
                {cols.map((col) => (
                  <button
                    key={col.key}
                    className={`th ${col.align === 'right' ? 'right' : ''}`}
                    onClick={() => toggleSort(col.key)}
                    role="columnheader"
                    aria-sort={sort?.key === col.key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}
                    type="button"
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }} title={col.key}>{col.label ?? col.key}</span>
                    {sort?.key === col.key && (sort.dir === 1 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
                  </button>
                ))}
              </div>
            </div>
            <div role="rowgroup" style={{ height: virtual.getTotalSize(), position: 'relative' }}>
              {virtual.getVirtualItems().map((item) => {
                const row = visible[item.index]
                return (
                  <div
                    key={item.key}
                    className="tr"
                    role="row"
                    style={{ gridTemplateColumns: template, position: 'absolute', top: 0, left: 0, width: '100%', height: ROW_HEIGHT, transform: `translateY(${item.start}px)` }}
                  >
                    {cols.map((col) => {
                      const v = getValue(col, row)
                      const text = cellText(col.key, v)
                      const isJson = typeof v === 'object' && v !== null
                      return (
                        <div key={col.key} className={`td ${col.align === 'right' ? 'right' : ''} ${isJson ? 'json' : ''}`} role="cell" title={text}>
                          {col.render ? col.render(row[col.key], row) : text}
                        </div>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
        <div className="table-foot">
          <span>
            {m.common.rows(formatNumber(visible.length), visible.length)}
            {visible.length !== rows.length && m.common.ofTotal(formatNumber(rows.length))}
          </span>
          <span>{m.common.columns(cols.length)}</span>
        </div>
      </div>
    </div>
  )
}
