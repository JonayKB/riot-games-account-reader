import type { Account, Dataset, GameId } from '../lib/model'
import { num, parseDate, str, type Row } from '../lib/values'

/* ---------- Small helpers ---------- */

export function countBy<T>(items: T[], key: (item: T) => string | null | undefined): [string, number][] {
  const map = new Map<string, number>()
  for (const item of items) {
    const k = key(item)
    if (k) map.set(k, (map.get(k) ?? 0) + 1)
  }
  return [...map].sort((a, b) => b[1] - a[1])
}

const monthIndex = (d: Date) => d.getFullYear() * 12 + d.getMonth()
export const monthDate = (idx: number) => new Date(Math.floor(idx / 12), idx % 12, 1)

/** Busiest calendar month (local time). */
export function peakMonth(dates: (Date | null)[]): { date: Date; count: number } | null {
  const top = countBy(dates.filter((d): d is Date => d !== null), (d) => String(monthIndex(d)))[0]
  return top ? { date: monthDate(Number(top[0])), count: top[1] } : null
}

export function isWin(outcome: string) {
  return /^(win|victory|won)$/i.test(outcome)
}
export function isLoss(outcome: string) {
  return /^(loss|defeat|lost)$/i.test(outcome)
}

/* ---------- Chat ---------- */

const STOPWORDS = new Set([
  'the', 'and', 'you', 'for', 'are', 'not', 'but', 'its', 'with', 'this', 'that', 'was', 'have', 'just', 'your', 'can', 'all', 'get', 'why',
  'que', 'los', 'las', 'del', 'por', 'con', 'una', 'para', 'pero', 'como', 'mas', 'más', 'esta', 'este', 'eso', 'muy', 'hay', 'era',
  'les', 'des', 'est', 'pas', 'une', 'und', 'der', 'die', 'das', 'ist', 'nicht', 'ich', 'mit', 'não', 'uma', 'com', 'você',
])

export interface ChatStats {
  messages: number
  games: number
  topMessage: { text: string; count: number } | null
  /** Up to five messages written more than once, most repeated first. */
  topMessages: { text: string; count: number }[]
  topWord: { word: string; count: number } | null
  gg: number
  longest: string | null
  channels: [string, number][]
}

export function chatStats(account: Account, game?: GameId): ChatStats {
  const games = account.chat.filter((g) => !game || g.game === game)
  const messages = games.flatMap((g) => g.messages)
  const normalized = (s: string) => s.trim().toLowerCase()
  const repeated = countBy(messages, (m) => normalized(m.text)).filter(([text, n]) => text && n > 1)
  const original = (key: string) => messages.find((m) => normalized(m.text) === key)!.text.trim()
  const topMessages = repeated.slice(0, 5).map(([key, count]) => ({ text: original(key), count }))
  const words = messages.flatMap((m) => normalized(m.text).split(/[^\p{L}\p{N}']+/u).filter((w) => w.length >= 2 && !STOPWORDS.has(w)))
  const topWord = countBy(words, (w) => w)[0]
  const longest = messages.reduce<string | null>((best, m) => (!best || m.text.length > best.length ? m.text : best), null)
  return {
    messages: messages.length,
    games: games.filter((g) => g.messages.length).length,
    topMessage: topMessages[0] ?? null,
    topMessages,
    topWord: topWord && topWord[1] > 1 ? { word: topWord[0], count: topWord[1] } : null,
    gg: messages.filter((m) => /\bgg\b/i.test(m.text)).length,
    longest,
    channels: countBy(messages, (m) => m.channel),
  }
}

/* ---------- Matches ---------- */

export interface MatchStats {
  total: number
  wins: number
  losses: number
  winRate: number | null
  hours: number | null
  best: { date: Date; count: number } | null
  months: { date: Date; count: number }[]
  longestWin: number
  longestLoss: number
  modes: [string, number][]
  types: [string, number][]
  first: Date | null
  last: Date | null
}

export function matchStats(rows: Row[]): MatchStats | null {
  if (!rows.length) return null
  const matches = rows
    .map((r) => {
      const start = parseDate(r.game_start_time_utc ?? r.start_time)
      const end = parseDate(r.game_end_time_utc ?? r.end_time)
      const secs = num(r.game_time_seconds ?? r.duration_seconds) ?? (start && end && end > start ? (end.getTime() - start.getTime()) / 1000 : null)
      return { outcome: str(r.game_outcome ?? r.outcome ?? r.result), date: start ?? end, secs, mode: str(r.game_mode), type: str(r.game_type) }
    })
    .sort((a, b) => (a.date?.getTime() ?? 0) - (b.date?.getTime() ?? 0))

  let longestWin = 0
  let longestLoss = 0
  let win = 0
  let loss = 0
  for (const m of matches) {
    if (isWin(m.outcome)) { win++; loss = 0 } else if (isLoss(m.outcome)) { loss++; win = 0 } else continue
    longestWin = Math.max(longestWin, win)
    longestLoss = Math.max(longestLoss, loss)
  }
  const wins = matches.filter((m) => isWin(m.outcome)).length
  const losses = matches.filter((m) => isLoss(m.outcome)).length
  const timed = matches.filter((m) => m.secs !== null)
  const dates = matches.map((m) => m.date)
  const monthCounts = countBy(dates.filter((d): d is Date => d !== null), (d) => String(monthIndex(d)))
    .map(([idx, count]) => ({ date: monthDate(Number(idx)), count }))
    .sort((a, b) => a.date.getTime() - b.date.getTime())

  return {
    total: matches.length,
    wins,
    losses,
    winRate: wins + losses ? wins / (wins + losses) : null,
    hours: timed.length ? timed.reduce((s, m) => s + (m.secs ?? 0), 0) / 3600 : null,
    best: peakMonth(dates),
    months: monthCounts,
    longestWin,
    longestLoss,
    modes: countBy(matches, (m) => (/tutorial/i.test(m.mode) ? 'Tutorial' : m.mode)),
    types: countBy(matches, (m) => m.type),
    first: matches.find((m) => m.date)?.date ?? null,
    last: [...matches].reverse().find((m) => m.date)?.date ?? null,
  }
}

/* ---------- Estimated matches ---------- */

/**
 * League and TFT exports carry no match history, only one chat file per match.
 * Those files count the matches; hours come from a typical match length.
 */
export const AVERAGE_MATCH_MINUTES: Partial<Record<GameId, number>> = { lol: 30, tft: 35 }
const ESTIMATED_GAMES = Object.keys(AVERAGE_MATCH_MINUTES) as GameId[]

export function estimatedMatches(account: Account, game: GameId): MatchStats | null {
  const minutes = AVERAGE_MATCH_MINUTES[game]
  if (!minutes) return null
  const perMatch = account.chat.filter((c) => c.game === game && c.perMatch)
  const rows = perMatch.map((c) => ({ game_start_time_utc: c.date ? c.date.toISOString() : null }))
  const stats = matchStats(rows)
  return stats && { ...stats, hours: (stats.total * minutes) / 60 }
}

/** Match stats from the match history, or estimated from chat files. */
export function gameMatches(account: Account, game: GameId): { stats: MatchStats; estimated: boolean } | null {
  const real = matchStats(datasetRows(account, game, /match_history/))
  if (real) return { stats: real, estimated: false }
  const est = estimatedMatches(account, game)
  return est ? { stats: est, estimated: true } : null
}

/* ---------- General ---------- */

export interface GeneralStats {
  first: Date | null
  last: Date | null
  years: number
  sessions: number
  months: { date: Date; count: number }[]
  peak: { date: Date; count: number } | null
  hours: number[]
  topHour: number | null
  nightShare: number
  ips: number
  paid: { total: number; currency: string; count: number } | null
  topYear: { year: number; amount: number } | null
  biggest: { amount: number; date: Date | null; game: GameId } | null
  matchesByGame: { game: GameId; total: number; hours: number | null; estimated: boolean }[]
  /** Games whose hours are estimated from an average match length. */
  estimated: GameId[]
  matches: number
  hoursPlayed: number
  chat: ChatStats
  reportsMade: number
  reportsReceived: number
  penalties: number
}

const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0)

export function generalStats(account: Account): GeneralStats {
  const loginDates = account.logins.map((r) => parseDate(r.event_time_utc ?? r.timestamp ?? r.date))
  const allDates = [
    ...loginDates,
    ...account.payments.map((p) => p.date),
    ...account.matches.flatMap((m) => [m.first, m.last]),
    ...account.audit.map((r) => parseDate(r.event_date)),
  ].filter((d): d is Date => d !== null)
  const first = allDates.length ? new Date(Math.min(...allDates.map((d) => d.getTime()))) : null
  const last = allDates.length ? new Date(Math.max(...allDates.map((d) => d.getTime()))) : null

  const hours = Array.from({ length: 24 }, () => 0)
  for (const d of loginDates) if (d) hours[d.getHours()]++
  const totalHours = hours.reduce((a, b) => a + b, 0)
  const topHour = totalHours ? hours.indexOf(Math.max(...hours)) : null

  const currency = countBy(account.payments, (p) => p.currency)[0]?.[0] ?? 'EUR'
  const payments = account.payments.filter((p) => p.currency === currency)
  const byYear = new Map<number, number>()
  for (const p of payments) if (p.date) byYear.set(p.date.getFullYear(), (byYear.get(p.date.getFullYear()) ?? 0) + p.amount)
  const topYearEntry = [...byYear].sort((a, b) => b[1] - a[1])[0]
  const biggest = payments.reduce<(typeof payments)[number] | null>((b, p) => (!b || p.amount > b.amount ? p : b), null)

  const byGame = [
    ...account.matches.map((m) => ({ game: m.game, total: m.total, hours: m.hours, estimated: false })),
    ...ESTIMATED_GAMES.filter((g) => !account.matches.some((m) => m.game === g)).flatMap((g) => {
      const e = estimatedMatches(account, g)
      return e ? [{ game: g, total: e.total, hours: e.hours, estimated: true }] : []
    }),
  ].sort((a, b) => b.total - a.total)

  const months = countBy(loginDates.filter((d): d is Date => d !== null), (d) => String(monthIndex(d)))
    .map(([idx, count]) => ({ date: monthDate(Number(idx)), count }))
    .sort((a, b) => a.date.getTime() - b.date.getTime())

  return {
    first,
    last,
    years: first && last ? Math.max(1, Math.round((last.getTime() - first.getTime()) / (365.25 * 24 * 3600 * 1000))) : 0,
    sessions: account.logins.length,
    months,
    peak: peakMonth(loginDates),
    hours,
    topHour,
    nightShare: totalHours ? hours.slice(0, 6).reduce((a, b) => a + b, 0) / totalHours : 0,
    ips: new Set(account.logins.map((r) => str(r.ip_address ?? r.ip)).filter((ip) => ip && ip !== 'Unknown')).size,
    paid: payments.length ? { total: payments.reduce((s, p) => s + p.amount, 0), currency, count: payments.length } : null,
    topYear: topYearEntry ? { year: topYearEntry[0], amount: topYearEntry[1] } : null,
    biggest: biggest ? { amount: biggest.amount, date: biggest.date, game: biggest.game } : null,
    matchesByGame: byGame,
    estimated: byGame.filter((m) => m.estimated).map((m) => m.game),
    matches: byGame.reduce((n, m) => n + m.total, 0),
    hoursPlayed: byGame.reduce((n, m) => n + (m.hours ?? 0), 0),
    chat: chatStats(account),
    reportsMade: account.reports.reduce((n, r) => n + sum(r.made), 0),
    reportsReceived: account.reports.reduce((n, r) => n + sum(r.received), 0),
    penalties: account.penalties.length,
  }
}

/* ---------- Per game ---------- */

export type CollectionKey = 'skins' | 'champions' | 'emotes' | 'icons' | 'wards' | 'crafting' | 'bundles' | 'boosts' | 'passes' | 'other'

const LOL_ITEM_KINDS: [RegExp, CollectionKey][] = [
  [/^wardskin/, 'wards'],
  [/^championsskin|^champion_skin|skin/, 'skins'],
  [/^champions?_/, 'champions'],
  [/^emote/, 'emotes'],
  [/^summoner_icon/, 'icons'],
  [/^hextech_crafting/, 'crafting'],
  [/^bundles?/, 'bundles'],
  [/^boosts?/, 'boosts'],
  [/^event_pass|pass/, 'passes'],
]

export interface LolStoreStats {
  rpSpent: number
  rpBought: number
  purchases: number
  refunds: number
  collection: [CollectionKey, number][]
  paid: number
}

export function lolStoreStats(account: Account): LolStoreStats | null {
  const rows = account.datasets.filter((d) => d.game === 'lol' && /store_transactions/.test(d.name)).flatMap((d) => d.rows ?? [])
  if (!rows.length) return null
  const purchases = rows.filter((r) => /PURCHASE/.test(str(r.type)) && !/RP/.test(str(r.type)))
  const kind = (id: string): CollectionKey => LOL_ITEM_KINDS.find(([re]) => re.test(id))?.[1] ?? 'other'
  return {
    rpSpent: rows.reduce((s, r) => s + Math.max(0, -(num(r.rp_delta) ?? 0)), 0),
    rpBought: rows.filter((r) => /USER_PURCHASED_RP/.test(str(r.type))).reduce((s, r) => s + Math.max(0, num(r.rp_delta) ?? 0), 0),
    purchases: purchases.length,
    refunds: rows.filter((r) => str(r.type) === 'REFUND').length,
    collection: countBy(purchases, (r) => kind(str(r.item_id).toLowerCase())).filter(([k]) => k !== 'other') as [CollectionKey, number][],
    paid: account.payments.filter((p) => p.game === 'lol').reduce((s, p) => s + p.amount, 0),
  }
}

export interface PaidCosmetic {
  kind: 'skin' | 'emote'
  id: number
  rp: number
  gift: boolean
  date: Date | null
}

/** Skins and emotes paid with RP, which is bought with real money. Refunds excluded. */
export function paidCosmetics(account: Account): PaidCosmetic[] {
  const rows = account.datasets.filter((d) => d.game === 'lol' && /store_transactions/.test(d.name)).flatMap((d) => d.rows ?? [])
  const out: PaidCosmetic[] = []
  const refunds = new Map<string, number>()
  for (const r of rows) if (/REFUND/.test(str(r.type))) refunds.set(str(r.item_id), (refunds.get(str(r.item_id)) ?? 0) + 1)
  for (const r of rows) {
    const rp = -(num(r.rp_delta) ?? 0)
    const m = /^(championsskin|emote)_(\d+)$/i.exec(str(r.item_id))
    if (!m || rp <= 0 || /REFUND/.test(str(r.type))) continue
    const pending = refunds.get(str(r.item_id)) ?? 0
    if (str(r.is_refunded) === '1' || pending) {
      refunds.set(str(r.item_id), Math.max(0, pending - 1))
      continue
    }
    out.push({ kind: m[1].toLowerCase() === 'emote' ? 'emote' : 'skin', id: Number(m[2]), rp, gift: /GIFT/.test(str(r.type)), date: parseDate(r.created) })
  }
  return out.sort((a, b) => b.rp - a.rp || (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0))
}

export function datasetRows(account: Account, game: GameId, re: RegExp): Row[] {
  return account.datasets.filter((d: Dataset) => d.game === game && re.test(d.name)).flatMap((d) => d.rows ?? [])
}

export function datasetRecord(account: Account, game: GameId, re: RegExp): Row | null {
  return account.datasets.find((d) => d.game === game && re.test(d.name) && d.record)?.record ?? null
}
