import type { ExportFiles } from './zip'
import { asObject, asRows, isObject, num, parseDate, str, type Row } from './values'

export type GameId = 'account' | 'lol' | 'tft' | 'valorant' | 'lor' | 'wildrift' | '2xko' | 'conduct' | 'support' | 'other'

export const GAME_NAMES: Record<GameId, string> = {
  account: 'Cuenta Riot',
  lol: 'League of Legends',
  tft: 'Teamfight Tactics',
  valorant: 'VALORANT',
  lor: 'Legends of Runeterra',
  wildrift: 'Wild Rift',
  '2xko': '2XKO',
  conduct: 'Conducta',
  support: 'Soporte',
  other: 'Otros',
}

/** Games that get their own page, in sidebar order. */
export const GAME_PAGES: GameId[] = ['lol', 'tft', 'valorant', 'lor', 'wildrift', '2xko', 'other']

const FOLDER_GAMES: Record<string, GameId> = {
  riotaccount: 'account',
  leagueoflegends: 'lol',
  league: 'lol',
  teamfighttactics: 'tft',
  tft: 'tft',
  valorant: 'valorant',
  legendsofruneterra: 'lor',
  wildrift: 'wildrift',
  '2xko': '2xko',
  penalties: 'conduct',
  zendesk: 'support',
}

export interface Dataset {
  /** Lowercased path, unique. */
  key: string
  /** Original path in the zip. */
  path: string
  game: GameId
  /** File name without extension, game prefix and `_uc` suffix: `match_history`. */
  name: string
  title: string
  size: number
  data: unknown
  /** Set when the file is a list of records (or a map of records, like Zendesk). */
  rows: Row[] | null
  /** Set when the file is a single record. */
  record: Row | null
  empty: boolean
}

const TITLES: [RegExp, string][] = [
  [/^account_info$/, 'Datos de la cuenta'],
  [/^atlas_login_event|login_event|login_history/, 'Inicios de sesión'],
  [/^account_audit_events/, 'Cambios en la cuenta'],
  [/^summoner$/, 'Invocador'],
  [/^clash$/, 'Clash'],
  [/grouped_reports$|^reports$/, 'Reportes'],
  [/^rp_purchase_history/, 'Compras de RP'],
  [/^store_transactions/, 'Transacciones de la tienda'],
  [/^penalty_history|penalt/, 'Sanciones'],
  [/^zendesk_tickets|tickets/, 'Tickets de soporte'],
  [/match_history/, 'Historial de partidas'],
  [/payment/, 'Pagos con dinero real'],
  [/purchase/, 'Compras en el juego'],
  [/audio_transcripts|transcript/, 'Transcripciones de voz'],
  [/chat/, 'Chat'],
  [/currency/, 'Divisas'],
  [/inventory/, 'Inventario'],
  [/mission|progression/, 'Progreso'],
  [/reward/, 'Recompensas'],
]

const GAME_PREFIX = /^(2xko|lor|valorant|wildrift|tft|league|lol)_/

export function normalizeName(path: string): string {
  const base = path.split('/').pop() ?? path
  return base
    .replace(/\.[a-z0-9]+$/i, '')
    .toLowerCase()
    .replace(GAME_PREFIX, '')
    .replace(/_uc$/, '')
}

export function titleFor(name: string): string {
  for (const [re, title] of TITLES) if (re.test(name)) return title
  const s = name.replace(/_/g, ' ')
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function gameFor(path: string): GameId {
  const folder = path.split('/')[0]?.toLowerCase() ?? ''
  return path.includes('/') ? (FOLDER_GAMES[folder] ?? 'other') : 'other'
}

function shape(data: unknown): Pick<Dataset, 'rows' | 'record' | 'empty'> {
  if (Array.isArray(data)) {
    const rows = asRows(data)
    // Lists of plain values become one-column rows so nothing is hidden
    const all = rows.length ? rows : data.map((value) => ({ valor: value }))
    return { rows: all, record: null, empty: all.length === 0 }
  }
  if (isObject(data)) {
    const values = Object.values(data)
    const keyedById = Object.keys(data).every((k) => /\d/.test(k))
    if (values.length > 0 && keyedById && values.every(isObject)) {
      // Map of records keyed by id (e.g. Zendesk tickets)
      return { rows: Object.entries(data).map(([id, v]) => ({ id, ...asObject(v) })), record: null, empty: false }
    }
    const empty = values.length === 0 || values.every((v) => isObject(v) && Object.keys(v).length === 0)
    return { rows: null, record: data, empty }
  }
  return { rows: null, record: null, empty: data === null || data === undefined || str(data).trim() === '' }
}

/* ---------- Chat ---------- */

export interface ChatMessage {
  gameId: string
  phase: string
  channel: string
  author: string
  text: string
  time: Date | null
}

export interface ChatGame {
  gameId: string
  game: GameId
  date: Date | null
  platform: string
  source: string
  messages: ChatMessage[]
}

const MESSAGE_TEXT_KEYS = ['chat', 'message', 'text', 'body', 'content']
const MESSAGE_TIME_KEYS = ['timestamp', 'time', 'sent_at', 'created', 'date', 'event_time_utc']

function toMessage(row: Row, gameId: string, phase: string): ChatMessage | null {
  const textKey = MESSAGE_TEXT_KEYS.find((k) => typeof row[k] === 'string')
  if (!textKey) return null
  const timeKey = MESSAGE_TIME_KEYS.find((k) => row[k] !== undefined)
  return {
    gameId,
    phase,
    channel: str(row.sent_to ?? row.channel ?? row.scope),
    author: str(row.riot_id ?? row.author ?? row.sender ?? row.game_name),
    text: str(row[textKey]),
    time: timeKey ? parseDate(row[timeKey]) : null,
  }
}

/** Reads League's per-match files and any flat chat log list (2XKO lobby chat, etc.). */
export function extractChat(datasets: Dataset[]): ChatGame[] {
  const games: ChatGame[] = []
  for (const ds of datasets) {
    if (!/chat/.test(ds.key)) continue
    const data = ds.data
    if (isObject(data) && isObject(data.chat_logs)) {
      const gameId = str(data.game_id) || ds.name
      const messages: ChatMessage[] = []
      for (const [phase, list] of Object.entries(data.chat_logs)) {
        for (const row of asRows(list)) {
          const m = toMessage(row, gameId, phase)
          if (m) messages.push(m)
        }
      }
      messages.sort((a, b) => (a.time?.getTime() ?? 0) - (b.time?.getTime() ?? 0))
      games.push({
        gameId,
        game: ds.game,
        date: parseDate(data.match_date_utc) ?? messages[0]?.time ?? null,
        platform: str(data.platform_id).toUpperCase(),
        source: ds.path,
        messages,
      })
    } else if (ds.rows?.length) {
      // Flat list: group by a game/lobby id when present
      const groups = new Map<string, ChatMessage[]>()
      for (const row of ds.rows) {
        const gameId = str(row.game_id ?? row.match_id ?? row.lobby_id ?? row.room_id) || ds.name
        const m = toMessage(row, gameId, str(row.phase ?? row.room_type))
        if (!m) continue
        groups.set(gameId, [...(groups.get(gameId) ?? []), m])
      }
      for (const [gameId, messages] of groups) {
        messages.sort((a, b) => (a.time?.getTime() ?? 0) - (b.time?.getTime() ?? 0))
        games.push({ gameId, game: ds.game, date: messages[0]?.time ?? null, platform: '', source: ds.path, messages })
      }
    }
  }
  return games.sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0))
}

/* ---------- Money ---------- */

export interface Payment {
  game: GameId
  date: Date | null
  amount: number
  currency: string
  method: string
  detail: string
  source: string
}

function firstDate(row: Row): Date | null {
  for (const [k, v] of Object.entries(row)) {
    if (/date|time|created/i.test(k)) {
      const d = parseDate(v)
      if (d) return d
    }
  }
  return null
}

/** Real-money payments from every game that has a payment or RP purchase file. */
export function extractPayments(datasets: Dataset[]): Payment[] {
  const out: Payment[] = []
  for (const ds of datasets) {
    if (!ds.rows || !/payment|rp_purchase/.test(ds.name)) continue
    for (const row of ds.rows) {
      const cents = num(row.real_currency_paid_x100)
      const amount = cents !== null ? cents / 100 : num(row.amount ?? row.price ?? row.amount_paid ?? row.total)
      if (amount === null) continue
      const granted = num(row.game_currency_granted)
      out.push({
        game: ds.game,
        date: firstDate(row),
        amount,
        currency: str(row.currency_code ?? row.currency_type ?? row.currency).toUpperCase() || 'EUR',
        method: str(row.payment_method ?? row.payment_type),
        detail: granted !== null ? `${granted} ${str(row.game_currency_type)}`.trim() : str(row.transaction_number ?? row.player_facing_purchase_id),
        source: ds.path,
      })
    }
  }
  return out.sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0))
}

/* ---------- Matches ---------- */

export interface MatchSummary {
  game: GameId
  source: string
  total: number
  outcomes: [string, number][]
  first: Date | null
  last: Date | null
  hours: number | null
}

export function summarizeMatches(ds: Dataset): MatchSummary | null {
  if (!ds.rows?.length || !/match_history/.test(ds.name)) return null
  const outcomes = new Map<string, number>()
  let first: Date | null = null
  let last: Date | null = null
  let seconds = 0
  let timed = 0
  for (const row of ds.rows) {
    const outcome = str(row.game_outcome ?? row.outcome ?? row.result) || 'Desconocido'
    outcomes.set(outcome, (outcomes.get(outcome) ?? 0) + 1)
    const start = parseDate(row.game_start_time_utc ?? row.start_time)
    const end = parseDate(row.game_end_time_utc ?? row.end_time)
    const d = start ?? end
    if (d && (!first || d < first)) first = d
    if (d && (!last || d > last)) last = d
    const dur = num(row.game_time_seconds ?? row.duration_seconds)
    if (dur !== null) {
      seconds += dur
      timed++
    } else if (start && end && end > start) {
      seconds += (end.getTime() - start.getTime()) / 1000
      timed++
    }
  }
  return {
    game: ds.game,
    source: ds.path,
    total: ds.rows.length,
    outcomes: [...outcomes].sort((a, b) => b[1] - a[1]),
    first,
    last,
    hours: timed ? seconds / 3600 : null,
  }
}

/* ---------- Reports ---------- */

export interface ReportGroup {
  game: GameId
  source: string
  made: Record<string, number>
  received: Record<string, number>
}

function counts(v: unknown): Record<string, number> {
  const out: Record<string, number> = {}
  for (const [k, n] of Object.entries(asObject(v))) {
    const value = num(n)
    if (value !== null) out[k] = value
  }
  return out
}

/* ---------- Account ---------- */

export interface Account {
  files: ExportFiles
  datasets: Dataset[]
  riotId: string
  platform: string
  profile: Row
  logins: Row[]
  audit: Row[]
  chat: ChatGame[]
  payments: Payment[]
  penalties: Row[]
  reports: ReportGroup[]
  tickets: Row[]
  matches: MatchSummary[]
}

const find = (datasets: Dataset[], game: GameId, re: RegExp) => datasets.filter((d) => d.game === game && re.test(d.name))

export function buildAccount(files: ExportFiles): Account {
  const datasets: Dataset[] = []
  for (const [key, file] of files) {
    if (!/\.json$/i.test(file.path)) continue
    const name = normalizeName(file.path)
    datasets.push({
      key,
      path: file.path,
      game: gameFor(file.path),
      name,
      title: titleFor(name),
      size: file.size,
      data: file.data,
      ...shape(file.data),
    })
  }
  datasets.sort((a, b) => a.path.localeCompare(b.path))

  const one = (game: GameId, re: RegExp) => asObject(find(datasets, game, re)[0]?.data)
  const info = one('account', /^account_info$/)
  const summoner = one('lol', /^summoner$/)
  const clash = one('lol', /^clash$/)
  const profile: Row = { ...info, ...summoner, ...clash }

  const riotId =
    str(summoner.riot_id) || (info.game_name ? `${str(info.game_name)}#${str(info.tagline)}` : '') || str(info.username)

  const rowsOf = (list: Dataset[]) => list.flatMap((d) => d.rows ?? [])

  const reports = datasets
    .filter((d) => /reports$/.test(d.name) && d.record)
    .map((d) => ({ game: d.game, source: d.path, made: counts(d.record?.reports_made), received: counts(d.record?.reports_received) }))

  const tickets = rowsOf(find(datasets, 'support', /ticket/)).sort(
    (a, b) => (parseDate(b.create_datetime)?.getTime() ?? 0) - (parseDate(a.create_datetime)?.getTime() ?? 0),
  )

  return {
    files,
    datasets,
    riotId,
    platform: str(summoner.lol_platform),
    profile,
    logins: rowsOf(find(datasets, 'account', /login/)),
    audit: rowsOf(find(datasets, 'account', /audit/)),
    chat: extractChat(datasets.filter((d) => d.game !== 'support')),
    payments: extractPayments(datasets),
    penalties: rowsOf(find(datasets, 'conduct', /./)),
    reports,
    tickets,
    matches: datasets.map(summarizeMatches).filter((m): m is MatchSummary => m !== null),
  }
}
