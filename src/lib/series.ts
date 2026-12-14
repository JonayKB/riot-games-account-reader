import type { Bar } from '../components/BarChart'

const monthLong = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const monthShort = new Intl.DateTimeFormat('es-ES', { month: 'short', timeZone: 'UTC' })

/** One bar per calendar month (UTC) from the first to the last entry, gaps included. */
export function monthlyBars(items: { date: Date | null; weight?: number }[]): Bar[] {
  const totals = new Map<number, number>()
  let min = Infinity
  let max = -Infinity
  for (const { date, weight = 1 } of items) {
    if (!date) continue
    const idx = date.getUTCFullYear() * 12 + date.getUTCMonth()
    totals.set(idx, (totals.get(idx) ?? 0) + weight)
    min = Math.min(min, idx)
    max = Math.max(max, idx)
  }
  if (!Number.isFinite(min)) return []
  const span = max - min + 1
  const bars: Bar[] = []
  for (let idx = min; idx <= max; idx++) {
    const year = Math.floor(idx / 12)
    const month = idx % 12
    const d = new Date(Date.UTC(year, month, 1))
    let tick: string | null = null
    if (span > 24) tick = month === 0 ? String(year) : null
    else if (span > 8) tick = month % 3 === 0 ? `${monthShort.format(d)} ${String(year).slice(2)}` : null
    else tick = monthShort.format(d)
    bars.push({ key: String(idx), label: monthLong.format(d), tick, value: totals.get(idx) ?? 0 })
  }
  return bars
}

/** One bar per year, gaps included. */
export function yearlyBars(items: { date: Date | null; weight?: number }[]): Bar[] {
  const totals = new Map<number, number>()
  for (const { date, weight = 1 } of items) {
    if (!date) continue
    const y = date.getUTCFullYear()
    totals.set(y, (totals.get(y) ?? 0) + weight)
  }
  if (!totals.size) return []
  const years = [...totals.keys()]
  const bars: Bar[] = []
  for (let y = Math.min(...years); y <= Math.max(...years); y++) {
    bars.push({ key: String(y), label: String(y), tick: String(y), value: totals.get(y) ?? 0 })
  }
  return bars
}
