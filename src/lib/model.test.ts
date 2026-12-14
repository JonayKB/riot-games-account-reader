import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { buildAccount, gameFor, normalizeName, titleFor } from './model'
import { readExportZip } from './zip'
import { parseDate } from './values'

function zip(files: Record<string, unknown>) {
  const entries: Record<string, Uint8Array> = {}
  for (const [path, data] of Object.entries(files)) entries[path] = strToU8(typeof data === 'string' ? data : JSON.stringify(data))
  return zipSync(entries).buffer as ArrayBuffer
}

const sample = {
  'riotAccount/account_info.json': { game_name: 'Tester', tagline: 'EUW', username: 'tester' },
  'riotAccount/atlas_login_event_uc.json': [
    { event_time_utc: '2024-01-02 10:00:00', event_type: 'Login', ip_address: '10.0.0.1', product: 'lol' },
    { event_time_utc: '2024-03-02 10:00:00', event_type: 'Logout', ip_address: '10.0.0.1', product: 'lol' },
  ],
  'leagueoflegends/summoner.json': { lol_platform: 'EUW1', riot_id: 'Tester#EUW' },
  'leagueoflegends/grouped_reports.json': { reports_made: { BOTTING: 2 }, reports_received: {} },
  'leagueoflegends/rp_purchase_history_uc.json': [{ amount: '20.00', created: '2021-12-26 23:01:30', currency_type: 'EUR', payment_type: 'paypal' }],
  'leagueoflegends/chat_logs_v2_uc/successes/1.json': {
    chat_logs: {
      in_game: [{ chat: 'gg', riot_id: 'Tester#EUW', sent_to: 'ALL', timestamp: 1700000002000 }],
      pre_game: [{ chat: 'mid', riot_id: 'Tester#EUW', sent_to: 'TEAM', timestamp: 1700000001000 }],
      post_game: [],
    },
    game_id: 1,
    match_date_utc: '2023-11-14',
    platform_id: 'euw1',
  },
  'valorant/valorant_payment_event_uc.json': [{ currency_code: 'EUR', real_currency_paid_x100: 1000, payment_time_utc: '2022-04-28 06:12:45', game_currency_granted: 1000, game_currency_type: 'VP' }],
  'valorant/valorant_match_history_uc.json': [
    { game_outcome: 'Win', game_start_time_utc: '2020-04-26 14:46:12', game_end_time_utc: '2020-04-26 15:16:12' },
    { game_outcome: 'Loss', game_start_time_utc: '2020-05-01 10:00:00', game_end_time_utc: '2020-05-01 10:30:00' },
  ],
  'penalties/penalty_history.json': [{ date_issued: '2026-07-17T12:52:15Z', status: 'LAPSED', restriction_type: 'CHAT_RESTRICTION' }],
  'zendesk/zendesk_tickets.json': { '123': { subject: 'Data', status: 'solved', comments: [{ author: 'Agent', comment: 'Hi' }], create_datetime: '2026-12-01 10:00:00' } },
  '2XKO/2xko_chat_logs_uc.json': [{ message: 'hola', lobby_id: 'L1', timestamp: '2026-01-01T10:00:00Z' }],
  '2xko/2xko_audio_transcripts_uc.json': [],
  'readme.csv': 'text',
}

describe('values', () => {
  it('parses every date format in the export', () => {
    expect(parseDate('2021-12-26 23:01:30')?.toISOString()).toBe('2021-12-26T23:01:30.000Z')
    expect(parseDate('2020-05-11T18:11:51.0103031+00:00')?.toISOString()).toBe('2020-05-11T18:11:51.010Z')
    expect(parseDate('2022-04-28 06:13:28.57')?.toISOString()).toBe('2022-04-28T06:13:28.570Z')
    expect(parseDate(1700000000000)?.getTime()).toBe(1700000000000)
    expect(parseDate('nope')).toBeNull()
  })
})

describe('model', () => {
  it('normalizes file names with and without the _uc suffix', () => {
    expect(normalizeName('riotAccount/atlas_login_event_uc.json')).toBe('atlas_login_event')
    expect(normalizeName('leagueoflegends/Grouped_Reports.json')).toBe('grouped_reports')
    expect(normalizeName('2XKO/2xko_game_match_history_uc.json')).toBe('game_match_history')
    expect(titleFor('game_match_history')).toBe('Historial de partidas')
    expect(gameFor('2XKO/x.json')).toBe('2xko')
    expect(gameFor('2xko/x.json')).toBe('2xko')
    expect(gameFor('newgame/x.json')).toBe('other')
  })

  it('builds the account from a zip', async () => {
    const account = buildAccount(await readExportZip(zip(sample)))
    expect(account.riotId).toBe('Tester#EUW')
    expect(account.platform).toBe('EUW1')
    expect(account.logins).toHaveLength(2)

    const lolChat = account.chat.find((g) => g.game === 'lol')!
    expect(lolChat.messages.map((m) => m.text)).toEqual(['mid', 'gg'])
    expect(account.chat.find((g) => g.game === '2xko')?.messages[0].text).toBe('hola')

    expect(account.payments.map((p) => p.amount).sort()).toEqual([10, 20])
    expect(account.reports[0].made).toEqual({ BOTTING: 2 })
    expect(account.tickets[0].id).toBe('123')
    expect(account.penalties).toHaveLength(1)

    const vm = account.matches.find((m) => m.game === 'valorant')!
    expect(vm.total).toBe(2)
    expect(vm.hours).toBeCloseTo(1)

    const transcripts = account.datasets.find((d) => d.name === 'audio_transcripts')!
    expect(transcripts.empty).toBe(true)
    expect(account.datasets.some((d) => d.path === 'readme.csv')).toBe(false)
  })
})
