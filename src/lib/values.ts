export type Row = Record<string, unknown>

export function isObject(v: unknown): v is Row {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

export function asRows(v: unknown): Row[] {
  return Array.isArray(v) ? v.filter(isObject) : []
}

export function asObject(v: unknown): Row {
  return isObject(v) ? v : {}
}

export function str(v: unknown): string {
  if (v === null || v === undefined) return ''
  return typeof v === 'string' ? v : String(v)
}

export function num(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    return Number.isFinite(n) ? n : null
  }
  return null
}

/**
 * Parses the date formats found in Riot exports:
 * `2021-12-26 23:01:30` (UTC), `2022-04-28 06:13:28.57`, ISO strings with up to
 * 7 fractional digits, `2026-09-16`, and epoch milliseconds.
 */
export function parseDate(v: unknown): Date | null {
  if (typeof v === 'number') return Number.isFinite(v) ? new Date(v) : null
  if (typeof v !== 'string' || v.trim() === '') return null
  let s = v.trim().replace(' ', 'T')
  s = s.replace(/(\.\d{3})\d+/, '$1') // JS dates only keep milliseconds
  if (!/(Z|[+-]\d{2}:?\d{2})$/.test(s) && s.includes('T')) s += 'Z'
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? null : d
}

const dateTimeFmt = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' })
const dateFmt = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium' })

export function formatDateTime(d: Date | null): string {
  return d ? dateTimeFmt.format(d) : '—'
}

export function formatDate(d: Date | null): string {
  return d ? dateFmt.format(d) : '—'
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency: currency || 'EUR' }).format(amount)
  } catch {
    return `${amount.toFixed(2)} ${currency}`
  }
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('es-ES').format(n)
}

/** `ASSISTING_ENEMY_TEAM` → `Assisting enemy team` */
export function humanize(key: string): string {
  const s = key.replace(/_/g, ' ').toLowerCase()
  return s.charAt(0).toUpperCase() + s.slice(1)
}
