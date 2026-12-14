import type { Account, GameId } from '../lib/model'
import { gameName } from '../lib/model'
import { label, t } from '../i18n'
import { asRows, dateFormat, formatDate, formatMoney, formatNumber, str } from '../lib/values'
import {
  AVERAGE_MATCH_MINUTES, accountTimeline, dayStreak, hextechStats, penaltyTimeline, productShare, supportStats, valorantStore,
  type ValorantBuy, chatStats, countBy, datasetRecord, datasetRows, gameMatches, generalStats, lolStoreStats, paidCosmetics,
  type ChatStats, type MatchStats, type PaidCosmetic,
} from './stats'

export type Visual =
  | { kind: 'hours'; values: number[]; highlight: number }
  | { kind: 'months'; values: { label: string; value: number }[] }
  | { kind: 'list'; items: { name: string; value: number; display: string }[] }
  | { kind: 'versus'; left: { label: string; value: number }; right: { label: string; value: number } }
  | { kind: 'quote'; text: string; note: string }
  | { kind: 'gallery'; items: PaidCosmetic[]; giftLabel: string }
  | { kind: 'vgallery'; items: ValorantBuy[] }
  | { kind: 'bars'; values: number[]; labels: string[]; highlight: number }
  | { kind: 'timeline'; items: { date: string; text: string; note?: string; lead?: boolean }[] }

export interface Slide {
  id: string
  kicker: string
  /** Big figure: a number that counts up, or plain text. */
  big: { value: number; format: (n: number) => string } | { text: string }
  title: string
  caption?: string
  extra?: string
  visual?: Visual
}

export interface SummaryItem {
  label: string
  value: string
}

export interface Story {
  id: string
  game: GameId | null
  name: string
  /** Cover art served from /games, when the game has one. */
  image: string | null
  slides: Slide[]
  summary: SummaryItem[]
}

const fmt = (n: number) => formatNumber(Math.round(n))
const pct = (n: number) => `${Math.round(n * 100)} %`
const monthYear = (d: Date) => dateFormat({ month: 'long', year: 'numeric' }).format(d)
const hourLabel = (h: number) => `${String(h).padStart(2, '0')}:00`
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const shortDate = (d: Date | null) => (d ? dateFormat({ month: 'short', year: 'numeric' }).format(d) : '—')
const GAME_ART: GameId[] = ['lol', 'tft', 'valorant', 'lor', 'wildrift', '2xko']
export const gameImage = (game: GameId | null) => (game && GAME_ART.includes(game) ? `./games/${game}.webp` : null)

function chatSlides(c: ChatStats, idPrefix: string): Slide[] {
  const w = t().wrapped
  const slides: Slide[] = []
  if (!c.messages) return slides
  const quote = c.topMessage
    ? { kind: 'quote' as const, text: c.topMessage.text, note: w.topMessage(c.topMessage.count) }
    : c.topWord
      ? { kind: 'quote' as const, text: c.topWord.word, note: w.topWord(c.topWord.count) }
      : undefined
  slides.push({
    id: `${idPrefix}-chat`,
    kicker: w.chatKicker,
    big: { value: c.messages, format: fmt },
    title: w.chatTitle,
    caption: c.gg ? w.gg(c.gg) : undefined,
    visual: quote,
  })
  if (c.topMessages.length > 1) {
    slides.push({
      id: `${idPrefix}-top-messages`,
      kicker: w.topMessagesKicker,
      big: { text: `“${c.topMessages[0].text}”` },
      title: w.topMessagesTitle,
      visual: { kind: 'list', items: c.topMessages.map((m) => ({ name: m.text, value: m.count, display: `× ${fmt(m.count)}` })) },
    })
  }
  const all = c.channels.find(([ch]) => ch === 'ALL')?.[1] ?? 0
  const team = c.channels.find(([ch]) => ch === 'TEAM')?.[1] ?? 0
  if (all && team) {
    slides.push({
      id: `${idPrefix}-split`,
      kicker: w.splitKicker,
      big: { text: pct(all / (all + team)) },
      title: w.splitTitle,
      visual: { kind: 'versus', left: { label: w.toAll, value: all }, right: { label: w.toTeam, value: team } },
    })
  }
  return slides
}

function reportSlides(account: Account, game: GameId | null, id: string): Slide[] {
  const w = t().wrapped
  const slide = reportSlide(account, game, id)
  if (!slide) return []
  const reasons = new Map<string, number>()
  for (const r of account.reports.filter((g) => !game || g.game === game)) {
    for (const [k, n] of Object.entries(r.received)) reasons.set(k, (reasons.get(k) ?? 0) + n)
  }
  const top = [...reasons].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])
  const total = top.reduce((n, [, v]) => n + v, 0)
  if (!top.length) return [slide]
  return [slide, {
    id: `${id}-reasons`,
    kicker: w.reasonsKicker,
    big: { value: total, format: fmt },
    title: w.reasonsTitle,
    visual: { kind: 'list', items: top.slice(0, 5).map(([k, v]) => ({ name: label(k), value: v, display: fmt(v) })) },
  }]
}

function reportSlide(account: Account, game: GameId | null, id: string): Slide | null {
  const w = t().wrapped
  const groups = account.reports.filter((r) => !game || r.game === game)
  const made = groups.reduce((n, r) => n + Object.values(r.made).reduce((a, b) => a + b, 0), 0)
  const received = groups.reduce((n, r) => n + Object.values(r.received).reduce((a, b) => a + b, 0), 0)
  if (!made && !received) return null
  const penalties = game ? account.penalties.filter((p) => gameOfScope(str(p.scope)) === game).length : account.penalties.length
  return {
    id,
    kicker: w.conductKicker,
    big: { text: `${fmt(made)} · ${fmt(received)}` },
    title: w.conductTitle,
    caption: w.penaltiesCaption(penalties),
    visual: { kind: 'versus', left: { label: w.made, value: made }, right: { label: w.received, value: received } },
  }
}

function gameOfScope(scope: string): GameId | null {
  if (/LEAGUE/.test(scope)) return 'lol'
  if (/VALORANT/.test(scope)) return 'valorant'
  if (/TFT|TEAMFIGHT/.test(scope)) return 'tft'
  if (/RUNETERRA|LOR/.test(scope)) return 'lor'
  if (/WILD/.test(scope)) return 'wildrift'
  return null
}

function matchSlides(m: MatchStats, id: string, estimatedMinutes?: number): Slide[] {
  const w = t().wrapped
  const range = m.first && m.last ? w.matchesCaption(monthYear(m.first), monthYear(m.last)) : undefined
  const slides: Slide[] = [{
    id: `${id}-matches`,
    kicker: w.matchesKicker,
    big: { value: m.total, format: fmt },
    title: w.matchesTitle,
    caption: estimatedMinutes && m.hours ? w.estimatedHours(fmt(m.hours), estimatedMinutes) : range,
    extra: estimatedMinutes ? [range, w.estimatedMatches].filter(Boolean).join('. ') : m.hours ? w.matchesHours(fmt(m.hours)) : undefined,
  }]
  if (m.winRate !== null) {
    slides.push({
      id: `${id}-winrate`,
      kicker: w.winKicker,
      big: { value: Math.round(m.winRate * 100), format: (n) => `${Math.round(n)} %` },
      title: w.winTitle,
      visual: { kind: 'versus', left: { label: w.wins, value: m.wins }, right: { label: w.losses, value: m.losses } },
    })
  }
  if (m.best && m.months.length > 2) {
    slides.push({
      id: `${id}-best`,
      kicker: w.bestKicker,
      big: { value: m.best.count, format: fmt },
      title: w.bestTitle,
      caption: w.bestCaption(monthYear(m.best.date)),
      visual: { kind: 'months', values: m.months.map((x) => ({ label: monthYear(x.date), value: x.count })) },
    })
  }
  if (m.longestWin > 1) {
    slides.push({
      id: `${id}-streak`,
      kicker: w.streakKicker,
      big: { value: m.longestWin, format: fmt },
      title: w.streakTitle,
      caption: m.longestLoss > 1 ? w.streakCaption(m.longestLoss) : undefined,
    })
  }
  const modes = m.modes.filter(([mode]) => mode && mode !== 'Not Applicable')
  if (modes.length > 1) {
    slides.push({
      id: `${id}-modes`,
      kicker: w.modesKicker,
      big: { text: modes[0][0] },
      title: w.modesTitle,
      visual: { kind: 'list', items: modes.slice(0, 5).map(([name, value]) => ({ name, value, display: fmt(value) })) },
    })
  }
  return slides
}

function purchasesSlide(account: Account, game: GameId, id: string): Slide | null {
  const w = t().wrapped
  const rows = datasetRows(account, game, /purchase/).filter((r) => !('real_currency_paid_x100' in r))
  if (!rows.length) return null
  const nameOf = (r: Record<string, unknown>) => str(r.item_name ?? r.purchased_item_name ?? r.item_type)
  const top = countBy(rows, nameOf)[0]
  return {
    id,
    kicker: w.purchasesKicker,
    big: { value: rows.length, format: fmt },
    title: w.purchasesTitle,
    caption: top && top[1] > 1 ? w.purchasesCaption(`${top[0]} (${top[1]})`) : undefined,
  }
}

function paidSlide(account: Account, game: GameId, id: string): { slide: Slide; total: string } | null {
  const w = t().wrapped
  const payments = account.payments.filter((p) => p.game === game)
  if (!payments.length) return null
  const currency = countBy(payments, (p) => p.currency)[0][0]
  const total = payments.filter((p) => p.currency === currency).reduce((s, p) => s + p.amount, 0)
  const money = (n: number) => formatMoney(n, currency)
  return { slide: { id, kicker: w.moneyKicker, big: { value: total, format: money }, title: w.paidTitle }, total: money(total) }
}

/* ---------- Stories ---------- */

export function generalStory(account: Account): Story {
  const w = t().wrapped
  const g = generalStats(account)
  const slides: Slide[] = []

  if (g.first && g.last) {
    slides.push({
      id: 'intro',
      kicker: w.introKicker,
      big: { value: g.years, format: fmt },
      title: w.introTitle(g.years),
      caption: w.introCaption(monthYear(g.first), monthYear(g.last)),
    })
  }
  if (g.sessions) {
    slides.push({
      id: 'sessions',
      kicker: w.sessionsKicker,
      big: { value: g.sessions, format: fmt },
      title: w.sessionsTitle,
      caption: g.peak ? w.sessionsCaption(monthYear(g.peak.date), fmt(g.peak.count)) : undefined,
      visual: g.months.length > 2 ? { kind: 'months', values: g.months.map((x) => ({ label: monthYear(x.date), value: x.count })) } : undefined,
    })
  }
  if (g.topHour !== null) {
    slides.push({
      id: 'hour',
      kicker: w.hourKicker,
      big: { text: hourLabel(g.topHour) },
      title: w.hourTitle,
      caption: g.nightShare >= 0.01 ? w.hourCaption(pct(g.nightShare)) : undefined,
      visual: { kind: 'hours', values: g.hours, highlight: g.topHour },
    })
  }
  const streak = dayStreak(account)
  if (streak && streak.days > 1) {
    const weekday = (i: number) => dateFormat({ weekday: 'long' }).format(new Date(2024, 0, 7 + i)) // 7 Jan 2024 is a Sunday
    const order = [1, 2, 3, 4, 5, 6, 0]
    const top = streak.weekdays.indexOf(Math.max(...streak.weekdays))
    slides.push({
      id: 'days',
      kicker: w.daysKicker,
      big: { value: streak.days, format: fmt },
      title: w.daysTitle,
      caption: w.daysCaption(formatDate(streak.from), formatDate(streak.to)),
      extra: capitalize(w.weekdayExtra(weekday(top))),
      visual: {
        kind: 'bars',
        values: order.map((i) => streak.weekdays[i]),
        labels: order.map((i) => weekday(i).slice(0, 3)),
        highlight: order.indexOf(top),
      },
    })
  }
  const products = productShare(account)
  const productTotal = products.reduce((n, p) => n + p.count, 0)
  if (products.length > 1) {
    const productName = (p: string) => (p === 'league' ? w.productLeague : p === 'tft' ? gameName('tft') : p)
    slides.push({
      id: 'products',
      kicker: w.productKicker,
      big: { value: Math.round((products[0].count / productTotal) * 100), format: (n) => `${Math.round(n)} %` },
      title: w.productTitle(productName(products[0].product)),
      caption: w.productCaption,
      visual: { kind: 'list', items: products.slice(0, 6).map((p) => ({ name: productName(p.product), value: p.count, display: p.count / productTotal < 0.005 ? '<1 %' : pct(p.count / productTotal) })) },
    })
  }
  const timeline = accountTimeline(account, g.first)
  if (timeline.length > 2) {
    slides.push({
      id: 'timeline',
      kicker: w.timelineKicker,
      big: { text: String(timeline[0].date.getFullYear()) },
      title: w.timelineTitle,
      visual: {
        kind: 'timeline',
        items: timeline.slice(0, 9).map((e, i) => ({ date: shortDate(e.date), text: w.timeline[e.key], note: e.count > 1 ? `× ${e.count}` : undefined, lead: i === 0 })),
      },
    })
  }
  if (g.ips > 1) {
    slides.push({ id: 'ips', kicker: w.ipsKicker, big: { value: g.ips, format: fmt }, title: w.ipsTitle, caption: w.ipsCaption })
  }
  if (g.paid) {
    const money = (n: number) => formatMoney(n, g.paid!.currency)
    slides.push({
      id: 'money',
      kicker: w.moneyKicker,
      big: { value: g.paid.total, format: money },
      title: w.moneyTitle,
      caption: g.topYear ? w.moneyCaption(g.topYear.year, money(g.topYear.amount)) : undefined,
      extra: g.biggest ? w.biggest(money(g.biggest.amount), gameName(g.biggest.game), formatDate(g.biggest.date)) : undefined,
    })
  }
  if (g.matches) {
    slides.push({
      id: 'games',
      kicker: w.gamesKicker,
      big: { value: g.matches, format: fmt },
      title: w.gamesTitle,
      caption: g.hoursPlayed ? w.gamesCaption(fmt(g.hoursPlayed)) : undefined,
      extra: g.estimated.length ? w.estimatedNote(g.estimated.map(gameName).join(', ')) : undefined,
      visual: { kind: 'list', items: g.matchesByGame.map((m) => ({ name: gameName(m.game), value: m.total, display: fmt(m.total) })) },
    })
  }
  slides.push(...chatSlides(g.chat, 'general').filter((s) => !s.id.endsWith('-split')))
  slides.push(...reportSlides(account, null, 'conduct'))
  const penalties = penaltyTimeline(account)
  if (penalties.length) {
    const active = penalties.filter((p) => p.active).length
    slides.push({
      id: 'penalties',
      kicker: w.penaltyKicker,
      big: { value: penalties.length, format: fmt },
      title: w.penaltyTitle,
      caption: w.penaltyActive(active),
      visual: {
        kind: 'timeline',
        items: penalties.slice(-8).map((p) => ({ date: shortDate(p.date), text: label(p.reason), note: p.active ? '●' : undefined, lead: p.active })),
      },
    })
  }
  const support = supportStats(account)
  if (support) {
    slides.push({
      id: 'support',
      kicker: w.supportKicker,
      big: { value: support.total, format: fmt },
      title: w.supportTitle,
      caption: support.closed ? w.supportCaption(support.closed) : undefined,
      visual: { kind: 'timeline', items: support.items.slice(-8).map((x) => ({ date: shortDate(x.date), text: x.subject || '—' })) },
    })
  }

  const summary: SummaryItem[] = [
    g.years ? { label: w.sumYears, value: fmt(g.years) } : null,
    g.sessions ? { label: w.sumSessions, value: fmt(g.sessions) } : null,
    g.paid ? { label: w.sumPaid, value: formatMoney(g.paid.total, g.paid.currency) } : null,
    g.matches ? { label: w.sumMatches, value: fmt(g.matches) } : null,
    g.hoursPlayed ? { label: w.sumHours, value: fmt(g.hoursPlayed) } : null,
    g.chat.messages ? { label: w.sumMessages, value: fmt(g.chat.messages) } : null,
    g.topHour !== null ? { label: w.sumTopHour, value: hourLabel(g.topHour) } : null,
    g.reportsMade ? { label: w.sumReports, value: fmt(g.reportsMade) } : null,
  ].filter((x): x is SummaryItem => x !== null)

  return { id: 'general', game: null, name: w.general, image: null, slides, summary }
}

export function gameStory(account: Account, game: GameId): Story | null {
  const w = t().wrapped
  const slides: Slide[] = []
  const summary: SummaryItem[] = []
  const matchRows = datasetRows(account, game, /match_history/)
  const played = gameMatches(account, game)
  const m = played?.stats ?? null

  if (game === 'lol') {
    const s = lolStoreStats(account)
    if (s) {
      slides.push({ id: 'lol-rp', kicker: w.storeKicker, big: { value: s.rpSpent, format: fmt }, title: w.rpTitle, caption: w.rpCaption(fmt(s.purchases)) })
      // Consumables (chests, keys, boosts) are the least telling part of a collection
      const owned = s.collection.filter(([k]) => k !== 'crafting' && k !== 'boosts')
      const lead = owned.find(([k]) => k === 'skins') ?? owned[0]
      if (lead && owned.length > 1) {
        const ordered = [lead, ...owned.filter((c) => c !== lead)]
        slides.push({
          id: 'lol-collection',
          kicker: w.collectionKicker,
          big: { value: lead[1], format: fmt },
          title: w.collection[lead[0]].toLowerCase(),
          caption: lead === owned[0] ? w.collectionTitle : undefined,
          visual: { kind: 'list', items: ordered.slice(0, 6).map(([k, v]) => ({ name: w.collection[k], value: v, display: fmt(v) })) },
        })
      }
      if (s.rpBought) {
        slides.push({
          id: 'lol-rp-bought',
          kicker: w.storeKicker,
          big: { value: s.rpBought, format: fmt },
          title: w.rpBoughtTitle,
          caption: s.paid ? w.rpBoughtCaption(formatMoney(s.paid, account.payments.find((p) => p.game === 'lol')?.currency ?? 'EUR')) : undefined,
        })
      }
      const paid = paidCosmetics(account)
      if (paid.length) {
        const skins = paid.filter((p) => p.kind === 'skin').length
        const emotes = paid.length - skins
        slides.push({
          id: 'lol-paid-cosmetics',
          kicker: w.paidKicker,
          big: { value: paid.length, format: fmt },
          title: w.paidSkinsTitle(skins, emotes),
          caption: w.paidSkinsCaption(fmt(paid.reduce((n, p) => n + p.rp, 0)), paid.filter((p) => p.gift).length),
          visual: { kind: 'gallery', items: paid, giftLabel: w.gift },
        })
      }
      const loot = hextechStats(account)
      if (loot) {
        slides.push({
          id: 'lol-loot',
          kicker: w.lootKicker,
          big: { value: loot.total, format: fmt },
          title: w.lootTitle,
          caption: loot.rp ? w.lootCaption(fmt(loot.rp)) : undefined,
          extra: loot.freeSkins ? w.lootSkins(fmt(loot.freeSkins)) : undefined,
          visual: loot.paid ? { kind: 'versus', left: { label: w.lootFree, value: loot.total - loot.paid }, right: { label: w.lootPaid, value: loot.paid } } : undefined,
        })
      }
      if (s.refunds) slides.push({ id: 'lol-refunds', kicker: w.refundsKicker, big: { value: s.refunds, format: fmt }, title: w.refundsTitle })
      summary.push({ label: w.sumRp, value: fmt(s.rpSpent) })
      const skins = s.collection.find(([k]) => k === 'skins')
      if (skins) summary.push({ label: w.sumSkins, value: fmt(skins[1]) })
    }
  }

  if (m) {
    slides.push(...matchSlides(m, game, played?.estimated ? AVERAGE_MATCH_MINUTES[game] : undefined))
    summary.push({ label: w.sumMatches, value: fmt(m.total) })
    if (m.winRate !== null) summary.push({ label: w.sumWinRate, value: pct(m.winRate) })
    if (m.hours) summary.push({ label: w.sumHours, value: fmt(m.hours) })
    if (m.longestWin > 1) summary.push({ label: w.sumStreak, value: fmt(m.longestWin) })
  }

  if (game === 'valorant') {
    const range = matchRows.filter((r) => /shootingrange|range/i.test(str(r.game_mode))).length
    if (range) slides.push({ id: 'val-range', kicker: w.rangeKicker, big: { value: range, format: fmt }, title: w.rangeTitle, caption: w.rangeCaption })
  }
  if (game === 'valorant') {
    const store = valorantStore(account)
    if (store && store.vp) {
      slides.push({
        id: 'val-store',
        kicker: w.valKicker,
        big: { value: store.vp, format: fmt },
        title: w.valTitle,
        caption: w.valCaption(store.buys.filter((b) => b.vp > 0).length, store.upgrades),
        visual: { kind: 'vgallery', items: store.buys.filter((b) => b.vp > 0) },
      })
    }
  }
  if (game === 'lor') {
    const pairs = countBy(matchRows, (r) => {
      const regions = [str(r.faction1), str(r.faction2)].filter((f) => f && f !== 'Unknown').sort()
      return regions.length === 2 ? regions.join(' + ') : null
    })
    if (pairs.length) {
      slides.push({
        id: 'lor-regions',
        kicker: w.regionsKicker,
        big: { value: pairs[0][1], format: fmt },
        title: w.regionsTitle,
        caption: pairs[0][0],
        visual: { kind: 'list', items: pairs.slice(0, 5).map(([name, value]) => ({ name, value, display: fmt(value) })) },
      })
    }
  }
  if (game === 'wildrift') {
    const inv = datasetRecord(account, game, /inventory/)
    const champions = asRows(inv?.champions).length || (Array.isArray(inv?.champions) ? (inv!.champions as unknown[]).length : 0)
    if (champions) {
      const skins = Array.isArray(inv?.skins) ? (inv!.skins as unknown[]).length : 0
      const emotes = Array.isArray(inv?.emotes) ? (inv!.emotes as unknown[]).length : 0
      slides.push({ id: 'wr-champions', kicker: w.collectionKicker, big: { value: champions, format: fmt }, title: w.championsTitle, caption: w.championsCaption(skins, emotes) })
    }
  }

  const purchases = game === 'lol' || slides.some((x) => x.id === 'val-store') ? null : purchasesSlide(account, game, `${game}-purchases`)
  if (purchases) slides.push(purchases)
  const paid = game === 'lol' ? null : paidSlide(account, game, `${game}-paid`)
  if (paid) {
    slides.push(paid.slide)
    summary.push({ label: w.sumPaid, value: paid.total })
  }

  const chat = chatStats(account, game)
  slides.push(...chatSlides(chat, game))
  if (chat.messages) summary.push({ label: w.sumMessages, value: fmt(chat.messages) })

  const conductSlides = reportSlides(account, game, `${game}-conduct`)
  slides.push(...conductSlides)
  const conduct = conductSlides.length > 0

  const penalties = account.penalties.filter((p) => gameOfScope(str(p.scope)) === game)
  if (penalties.length && !conduct) {
    const top = countBy(penalties, (p) => str(p.restriction_type || p.restriction_reason))[0]
    slides.push({ id: `${game}-penalties`, kicker: w.penaltiesKicker, big: { value: penalties.length, format: fmt }, title: w.penaltiesTitle, caption: top ? label(top[0]) : undefined })
  }

  if (slides.length < 2) return null
  return { id: game, game, name: gameName(game), image: gameImage(game), slides, summary: summary.slice(0, 6) }
}

export function allStories(account: Account): { general: Story; games: Story[] } {
  const games: GameId[] = ['lol', 'valorant', 'tft', 'lor', 'wildrift', '2xko', 'other']
  return {
    general: generalStory(account),
    games: games.map((g) => gameStory(account, g)).filter((s): s is Story => s !== null),
  }
}
