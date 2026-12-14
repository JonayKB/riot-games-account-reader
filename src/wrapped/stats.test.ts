import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { buildAccount } from '../lib/model'
import { readExportZip } from '../lib/zip'
import { accountTimeline, chatStats, dayStreak, gameMatches, productShare, generalStats, lolStoreStats, matchStats, paidCosmetics } from './stats'
import { allStories } from './slides'

const match = (outcome: string, day: number) => ({
  game_outcome: outcome,
  game_start_time_utc: `2024-01-${String(day).padStart(2, '0')} 10:00:00`,
  game_end_time_utc: `2024-01-${String(day).padStart(2, '0')} 10:30:00`,
  game_mode: day % 2 ? 'Ranked' : 'Unrated',
})

async function account() {
  const files: Record<string, unknown> = {
    'riotAccount/atlas_login_event_uc.json': [
      { event_time_utc: '2024-01-02 22:00:00', event_type: 'Login', ip_address: '10.0.0.1' },
      { event_time_utc: '2024-01-03 22:10:00', event_type: 'Login', ip_address: '10.0.0.2', product: 'VALORANT' },
      { event_time_utc: '2024-01-04 12:10:00', event_type: 'Login', ip_address: '10.0.0.2', product: 'League/TFT PC' },
      { event_time_utc: '2024-01-04 13:10:00', event_type: 'Login', ip_address: '10.0.0.2', product: 'riot_client' },
      { event_time_utc: '2020-01-03 22:10:00', event_type: 'Login', ip_address: 'Unknown' },
    ],
    'riotAccount/account_audit_events_v2_uc.json': [
      { event_type: 'PASSWORD_CHANGE', event_date: '2022-05-01 10:00:00', description: null },
      { event_type: 'PASSWORD_CHANGE', event_date: '2021-05-01 10:00:00', description: null },
      { event_type: 'USER_FIELD_CHANGED', event_date: '2023-01-01 10:00:00', description: 'alias' },
      { event_type: 'EMAIL', event_date: '2023-01-02 10:00:00', description: 'delivered' },
    ],
    'leagueoflegends/summoner.json': { riot_id: 'Tester#EUW' },
    'leagueoflegends/store_transactions_uc.json': [
      { type: 'PURCHASE', item_id: 'championsskin_1', rp_delta: -1350 },
      { type: 'PURCHASE', item_id: 'championsskin_2', rp_delta: -975 },
      { type: 'PURCHASE', item_id: 'emote_3', rp_delta: -350 },
      { type: 'PURCHASED_GIFT', item_id: 'championsskin_4', rp_delta: -520 },
      { type: 'PURCHASE', item_id: 'championsskin_5', rp_delta: 0, ip_delta: -10 },
      { type: 'USER_PURCHASED_RP', item_id: 'rp_1', rp_delta: 2800 },
      { type: 'REFUND', item_id: 'championsskin_2', rp_delta: 975 },
    ],
    'leagueoflegends/chat_logs_v2_uc/successes/1.json': {
      chat_logs: { in_game: [
        { chat: 'gg', sent_to: 'ALL', timestamp: 1 },
        { chat: 'GG ', sent_to: 'ALL', timestamp: 2 },
        { chat: 'mid gap', sent_to: 'TEAM', timestamp: 3 },
      ] },
      game_id: 1,
    },
    'valorant/valorant_match_history_uc.json': [
      match('Win', 1), match('Win', 2), match('Win', 3), match('Loss', 4), match('Loss', 5), match('Win', 6),
    ],
    'leagueoflegends/rp_purchase_history_uc.json': [{ amount: '20.00', created: '2023-01-01 10:00:00', currency_type: 'EUR' }],
  }
  const entries: Record<string, Uint8Array> = {}
  for (const [k, v] of Object.entries(files)) entries[k] = strToU8(JSON.stringify(v))
  return buildAccount(await readExportZip(zipSync(entries).buffer as ArrayBuffer))
}

describe('wrapped stats', () => {
  it('lists cosmetics paid with RP, without refunds or free unlocks', async () => {
    const paid = paidCosmetics(await account())
    expect(paid.map((p) => [p.kind, p.id, p.gift])).toEqual([
      ['skin', 1, false], ['skin', 4, true], ['emote', 3, false],
    ])
  })

  it('finds the longest run of days, the product split and the account timeline', async () => {
    const a = await account()
    expect(dayStreak(a)!.days).toBe(3)
    expect(productShare(a).map((p) => p.product).sort()).toEqual(['VALORANT', 'league'])
    const tl = accountTimeline(a, null)
    expect(tl.map((e) => e.key)).toEqual(['password', 'riotId', 'firstPayment'])
    expect(tl[0].count).toBe(2)
  })

  it('estimates League matches from per-match chat files', async () => {
    const lol = gameMatches(await account(), 'lol')!
    expect(lol.estimated).toBe(true)
    expect(lol.stats.total).toBe(1)
    expect(lol.stats.hours).toBeCloseTo(0.5)
  })

  it('computes streaks, win rate and modes', async () => {
    const a = await account()
    const m = matchStats(a.datasets.find((d) => d.game === 'valorant')!.rows!)!
    expect(m.total).toBe(6)
    expect(m.longestWin).toBe(3)
    expect(m.longestLoss).toBe(2)
    expect(m.winRate).toBeCloseTo(4 / 6)
    expect(m.hours).toBeCloseTo(3)
    expect(m.modes[0][1]).toBe(3)
  })

  it('finds the most repeated message ignoring case', async () => {
    const c = chatStats(await account())
    expect(c.messages).toBe(3)
    expect(c.topMessage?.count).toBe(2)
    expect(c.gg).toBe(2)
    expect(c.topMessages).toEqual([{ text: 'gg', count: 2 }])
  })

  it('summarizes the LoL store', async () => {
    const s = lolStoreStats(await account())!
    expect(s.rpSpent).toBe(3195)
    expect(s.rpBought).toBe(2800)
    expect(s.refunds).toBe(1)
    expect(s.collection[0]).toEqual(['skins', 4])
  })

  it('builds general stats and stories', async () => {
    const a = await account()
    const g = generalStats(a)
    expect(g.ips).toBe(2)
    expect(g.years).toBeGreaterThanOrEqual(4)
    const { general, games } = allStories(a)
    expect(general.slides.length).toBeGreaterThan(3)
    expect(games.map((s) => s.id)).toEqual(expect.arrayContaining(['lol', 'valorant']))
  })
})
